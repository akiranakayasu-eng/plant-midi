#!/usr/bin/env python3
"""exp-b: 全端子に同時に触れ、体が GND につながったときの合計電流 (µA)。抵抗 1 本の短絡と、分圧の抵抗 1 本の開放を試す。
分圧の下側は 3 本並列: R18/R20/R21 (36k x3 = 12k)、R13/R22/R23 (30k x3 = 10k)。
R24 (1M, SK2-GND) は R11 が開放したとき U4A の入力を 0 V にする。
全抵抗の総当たりは fault_sweep.py。
条件: 3.3 V は +1.5 %、電流を決める抵抗は -1 %、分圧の誤差 +2 %。オペアンプ・TVS・スイッチの故障は含まない。"""
V33 = 3.3 * 1.015
TOL = 0.99

def voltages(short=None):
    top = [20e3, 20e3, 20e3]          # 励起の減衰 R10, R16, R17
    vtop = [49.9e3, 49.9e3]           # VMID の分圧 R12, R19
    bot = [36e3] * 3                  # 励起の下側 R18, R20, R21 (並列)
    vbot = [30e3] * 3                 # VMID の下側 R13, R22, R23 (並列)
    if short == "exc_div": top = top[1:]
    if short == "vmid_div": vtop = vtop[1:]
    if short == "exc_bot_open": bot = bot[1:]
    if short == "vmid_bot_open": vbot = vbot[1:]
    r11, r24 = 10e3, 1e6
    if short == "r11_short": r11 = 0.0
    rb = 1 / sum(1 / r for r in bot)
    if short != "r11_open": rb = 1 / (1 / rb + 1 / (r11 + r24))   # R11+R24 も SK1 の負荷
    rvb = 1 / sum(1 / r for r in vbot)
    exc_max = V33 * rb / (sum(top) + rb) * 1.02           # PWM が High に張り付いた値
    exc_max *= 0 if short == "r11_open" else r24 / (r11 + r24)  # EXC = SK2
    vmid = V33 * rvb / (sum(vtop) + rvb) * 1.02
    return exc_max, vmid

def total(mode, exc, vmid, short=None):
    """mode: A / B / MIX (スイッチ = 抵抗式。MIX = 電極も素肌も EXC のジャンパー混在)、TSC-A / TSC-B (A/B は素肌ジャンパー)。"""
    skin_src = vmid if mode.endswith("A") else exc    # "MIX" は exc
    skin_r = (330e3 if short == "skin" else 660e3) * TOL
    i = skin_src / skin_r
    if mode.startswith("TSC"):
        r = (390e3 if short == "tsc" else 780e3) * TOL
        i += V33 / r
    else:
        src = exc if mode in ("A", "MIX") else vmid
        rs = [1.66e6] * 16
        if short == "series": rs[0] = 1.33e6   # 330k 1 本
        if short == "bias": rs[0] = 660e3      # 1M
        i += sum(src / (r * TOL) for r in rs)
    return i * 1e6

print("mode   | 通常 直流 | 通常 ピーク | 出力が上限に張り付き | 短絡の最悪 (どれ) | 開放の最悪 (どれ)")
for mode in ("A", "B", "MIX", "TSC-A", "TSC-B"):
    exc_max, vmid_hi = voltages()
    vmid, peak = 0.30, 0.50                      # ファームの通常値: 中心 0.30 V、振幅 ±0.2 V
    dc = total(mode, vmid, vmid); pk = total(mode, peak, vmid)
    if mode.startswith("TSC"):                   # TSC の直流は充放電の平均なのでピーク (VDD) で見る
        dc = pk
    stuck = max(total(mode, exc_max, vmid_hi), total(mode, 0, vmid_hi))
    def worst(faults):
        out = []
        for f in faults:
            e, v = voltages(f)
            out.append((max(total(mode, e, v, f), total(mode, 0, v, f)), f))
        return max(out)
    w = worst(("exc_div", "vmid_div", "skin", "series", "bias", "tsc", "r11_short"))
    o = worst(("exc_bot_open", "vmid_bot_open", "r11_open"))
    print("%-6s | %8.2f | %10.2f | %19.2f | %5.2f (%s) | %5.2f (%s)" % (mode, dc, pk, stuck, w[0], w[1], o[0], o[1]))
    assert w[0] <= 10.0 and o[0] <= 10.0
    for f in ("r11_open", "r11_short"):
        print("         %-9s %.2f" % (f, worst((f,))[0]))
for f in (None, "exc_bot_open", "vmid_bot_open", "r11_open", "r11_short"):
    print(f, "EXC max %.3f V, VMID %.3f V (誤差込み)" % voltages(f))
