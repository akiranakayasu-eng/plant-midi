#!/usr/bin/env python3
"""exp-b: netlist.net の全抵抗を 1 本ずつ開放・短絡して直流を解き、全端子に触れて体が GND のときの合計電流 (µA) を出す。
オペアンプ U4 は理想の電圧フォロワー (+入力がどこにもつながらなければ出力は電源に張り付くとみなす)。
条件は current_sum.py と同じ: 3.3 V は +1.5 %、抵抗は -1 %、U4 の出力は +2 %。抵抗以外の故障は含まない。"""
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
S = open(os.path.join(HERE, "..", "netlist.net")).read()
V33, TOL, UP, SHORT = 3.3 * 1.015, 0.99, 1.02, 0.01

values = dict(re.findall(r'\(comp\s*\(ref "([^"]+)"\)\s*\(value "([^"]*)"\)', S))
pins = {}
for blk in re.split(r'\(net\s*\(code', S)[1:]:
    name = re.search(r'\(name "([^"]*)"\)', blk).group(1).lstrip("/")
    for r, p in re.findall(r'\(node\s*\(ref "([^"]+)"\)\s*\(pin "([^"]+)"\)', blk):
        pins[(r, p)] = name

def ohms(v):
    m = re.match(r"([\d.]+)([kM]?)", v)
    return float(m.group(1)) * {"": 1, "k": 1e3, "M": 1e6}[m.group(2)]

R = {r: (pins[(r, "1")], pins[(r, "2")], ohms(v)) for r, v in values.items() if re.match(r"R\d+$", r)}
TERMS = ["EL%d" % k for k in range(1, 17)] + ["SKIN", "TEL"]
# 名前: (SW3, JP4, JP5)
MODES = {"A": ("RES", "EXC", "VMID"), "B": ("RES", "VMID", "EXC"), "MIX": ("RES", "EXC", "EXC"),
         "MIX2": ("RES", "VMID", "VMID"), "TSC-A": ("TSC", None, "VMID"), "TSC-B": ("TSC", None, "EXC")}

def solve(res, fixed):
    """固定電圧につながるノードの電圧を返す。"""
    adj = {}
    for a, b, r in res:
        if a != b:
            adj.setdefault(a, []).append((b, 1 / r))
            adj.setdefault(b, []).append((a, 1 / r))
    seen, todo = set(fixed), list(fixed)
    while todo:
        for b, _ in adj.get(todo.pop(), []):
            if b not in seen:
                seen.add(b)
                todo.append(b)
    unk = sorted(n for n in seen if n not in fixed)
    idx = {n: i for i, n in enumerate(unk)}
    M = [dict() for _ in unk]
    rhs = [0.0] * len(unk)
    for n, i in idx.items():
        for b, g in adj.get(n, []):
            M[i][i] = M[i].get(i, 0) + g
            if b in fixed:
                rhs[i] += g * fixed[b]
            else:
                M[i][idx[b]] = M[i].get(idx[b], 0) - g
    for i in range(len(unk)):                      # 疎なガウス消去 (対角優位)
        for j in [j for j in M[i] if j > i]:
            f = M[j].get(i, 0) / M[i][i]
            for k, v in M[i].items():
                if k > i:
                    M[j][k] = M[j].get(k, 0) - f * v
            rhs[j] -= f * rhs[i]
            M[j].pop(i, None)
    x = [0.0] * len(unk)
    for i in reversed(range(len(unk))):
        x[i] = (rhs[i] - sum(v * x[k] for k, v in M[i].items() if k > i)) / M[i][i]
    out = dict(fixed)
    out.update({n: x[i] for n, i in idx.items()})
    return out

def total(mode, pwm, fault=None):
    sw, jp4, jp5 = MODES[mode]
    alias = {}
    def find(n):
        while n in alias:
            n = alias[n]
        return n
    def join(a, b):                                # a を b に合流
        alias[find(a)] = find(b)
    join("SKIN_DRV", jp5)
    if sw == "RES":
        join("BUS", "BUS_SRC")
        join("BUS_SRC", jp4)
    else:
        join("TSC_SW", "TEL")
        join("TSC_SEL", "TSC1")
    res = []
    for ref, (a, b, r) in R.items():
        if fault == (ref, "open"):
            continue
        r = SHORT if fault == (ref, "short") else r * TOL
        res.append((find(a), find(b), r))
    fixed = {find(t): 0.0 for t in TERMS}
    fixed.update({"GND": 0.0, "+3V3": V33, "+3V3A": V33, "PWM_EXC": pwm})
    if sw == "TSC":
        fixed[find("TSC1")] = V33                  # TSC のピンが High
    first = solve(res, dict(fixed, EXC=0.0, VMID=0.0))
    for out, inp in (("EXC", pins[("U4", "3")]), ("VMID", pins[("U4", "5")])):
        fixed[out] = min(first[inp] * UP, V33) if inp in first else V33
    v = solve(res, fixed)
    terms = {find(t) for t in TERMS}
    i = 0.0
    for a, b, r in res:
        for t, o in ((a, b), (b, a)):
            if t in terms and o not in terms and o in v:
                i += v[o] / r
    return i * 1e6

def worst(fault=None):
    return {m: max(total(m, p, fault) for p in (0.0, V33)) for m in MODES}

def label(ref):
    n = int(ref[1:])
    for lo, text in ((101, "R101-R116 電極の直列 (端子側)"), (121, "R121-R136 電極の直列 (内側)"),
                     (141, "R141-R156 電極のバイアス 1M"), (161, "R161-R176 バッファ出力 100")):
        if lo <= n < lo + 16:
            return text
    names = {1: "USB CC", 2: "USB CC", 3: "USB シールド", 4: "電源 LED", 5: "BOOT0", 6: "プルアップ", 7: "プルアップ",
             8: "状態 LED", 10: "励起の減衰", 16: "励起の減衰", 17: "励起の減衰", 18: "励起の下側", 20: "励起の下側",
             21: "励起の下側", 11: "フィルター (SK1-SK2)", 24: "U4A 入力-GND", 12: "VMID の上側", 19: "VMID の上側",
             13: "VMID の下側", 22: "VMID の下側", 23: "VMID の下側", 14: "素肌の直列", 15: "素肌の直列",
             201: "TSC の直列", 202: "TSC の直列"}
    return "%s %s" % (ref, names[n])

normal = worst()
print("故障なし (PWM が High に張り付き): " + ", ".join("%s %.2f" % kv for kv in normal.items()))
rows = {}
overall = (0, "")
for ref in sorted(R, key=lambda r: int(r[1:])):
    cells = []
    for kind in ("open", "short"):
        w = worst((ref, kind))
        m = max(w, key=w.get)
        cells.append((w[m], m))
        overall = max(overall, (w[m], "%s %s %s" % (ref, kind, m)))
    old = rows.get(label(ref))
    rows[label(ref)] = cells if old is None else [max(a, b) for a, b in zip(old, cells)]
print("\n| 抵抗 | 開放の最悪 µA (つなぎ方) | 短絡の最悪 µA (つなぎ方) |\n| --- | --- | --- |")
for name, c in rows.items():
    print("| %s | %.2f (%s) | %.2f (%s) |" % (name, c[0][0], c[0][1], c[1][0], c[1][1]))
print("\n抵抗 %d 本 x 開放・短絡。全体の最悪 %.2f µA (%s)" % (len(R), overall[0], overall[1]))
assert overall[0] <= 10.0, "10 uA を超える故障がある"
