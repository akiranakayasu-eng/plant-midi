# prox: 近接（テルミン的）デバイス 設計 v0.1 / proximity (theremin-like) device design v0.1

[日本語](#日本語) | [English](#english)

## 日本語

状態: 設計案 v0.1（別スレッドの点検を反映）。**変更はまだ点検していない。** 方式は exp-a の近接測定のあとで確定する。電極に触れたときの電流は 10 µA 以下（Akira さん決定、下記）。

### 目的
アンテナに近づけた手の距離を連続値で MIDI にする。触れず、体に直流を流さない。

### 方式
| 方式 | 内容 | 判断 |
|---|---|---|
| A. 抵抗・容量の I/Q（exp-a と同じ） | kHz の励起、短い電極 | 近接の変化は長い線で 0.2〜0.5 %。専用電極での実測を exp-a で |
| **B. LC 共振の容量デジタル変換（TI FDC2x1x）** | 共振周波数の変化を最大 28 ビットで読む | **第一候補（妥当と点検済み）** |
| C. 古典テルミン | 2 発振器のうなり | B で足りれば不要 |

### FDC2x1x の事実と設計への反映
- **シールド駆動は無い**（内蔵は FDC1004）。電極の裏に GND の板があると感度が大きく落ちる（TI SNOA940A）。→ シールドなしの短い配線を基本にし、GND は電極から離す。駆動シールドが要るなら外付けバッファで作り、試作で比べる。
- **検出距離は電極の大きさしだい**: 四角い銅板で 約 1 cm² → 16 cm、25 cm² → 30 cm、81 cm² → 48 cm、144 cm² → 60 cm（SNOA940A 図 3、手を検出できた距離）。音程を連続で操れる距離はもっと短いはず（推測）。→ 目標距離と電極の大きさを組で決める（5×5〜9×9 cm 以上）。
- **速さと分解能は両立しない**: 4.08 kSPS は 1 チャンネルのとき。最大分解能では 1 本約 26 ms、2 本で約 19 Hz。1 本 5 ms（2 本で 100 Hz）なら RCOUNT は約 12,500（計算）。→ 更新速度の目標を 100 Hz とし、そのときの分解能を exp-d で測る。
- **基準クロック**: 精度が要るなら外部クロック（2〜40 MHz）。→ exp-d で CLKIN に MCU のクロック出力をつなげる配線を用意し、内蔵と比べる。
- 2 本の電極なら **FDC2212（2 チャンネル、WSON 12）**で足りる。FDC2214 は 4 チャンネル（WQFN 16）。どちらも 4×4 mm の足なしパッケージ。I2C は 400 kHz まで、電源 2.7〜3.6 V。
- 14 ビット CC は CC 20（上位）/ CC 52（下位）（MIDI の決まり）。

### 安全（再点検を反映。この節の変更は未点検）
- 触れたときの電流は **電極の電圧 × 2π × 周波数 × 結合容量**で決まる（FDC の駆動電流 IDRIVE では決まらない。前の版の「IDRIVE の最小と絶縁容量から計算」は誤り）。むき出しの電極に 1.8 V・1 MHz・体の対地容量 100 pF で触れると約 1 mA（ピーク、計算）。
- **決定（Akira さん 12/11）: touch16 と同じ決まり**（全電極の合計 10 µA 以下、体が GND につながっていても、単一故障を含めて）。電極 2 本なら各 5 µA 以下。10 µA は **ピークで数える**（安全側。touch16 と同じ。この選択は点検で未定とされたため、反対があれば直す）。
- 計算の目安（点検文書より）: 1.8 V・1 MHz では電極と体の間の直列容量が 0.44 pF 以下でないと各 5 µA を守れず、絶縁だけでは 5×5 cm・厚さ 10 mm でも約 75 µA。100 kHz・1.8 V なら各 4.4 pF（2 個直列で 2.2 pF）、100 kHz・1.2 V なら 5×5 cm・絶縁 10 mm でちょうど 5 µA。
- 設計: **電極と回路の間に直列コンデンサ 2 個（C0G）を入れ、部品で電流を保証**する。励起は **100 kHz 以下**を目安にする。単一故障（コンデンサ短絡、絶縁の破れ、共振コンデンサの開放による周波数上昇、振幅上昇）ごとの合計電流を表にして書く（未計算）。
- 影響: この条件では TI の距離の図（MHz 帯）は当てはまらず、電極 5 pF の仮定で感度は約 1/11 以下に落ちる。**方式 A（exp-a の測り方）との比較が前より重要**。exp-a の近接測定の結果を見て、方式 B を続けるか決める。容量の小さい ESD 保護も入れる。

### MIDI への割り付けと設定
電極 1（ピッチ）→ CC 20/52（または連続ピッチ用にノート＋ピッチベンド）、電極 2（音量）→ CC 21。手が無いときの値、距離の校正（基準値と最大）、平滑は、ch1 の独自 CC（plant・touch16 と同じ流儀、SysEx は使わない）で設定する。

### 試作 exp-d
STM32F072＋FDC2212（または 2214）＋電極 2 本のコネクター。インダクタとコンデンサを差し替えられる形（共振周波数を測って選ぶ）。外部クロック用の配線。

### 入手性
FDC2214 は ti.com で ACTIVE。FDC2214RGHR は DigiKey で在庫約 7,100 個、納期 18 週（検索要約）。2 社目は bom-sourcing で確認する。

## English

Status: design v0.1, reflecting the separate-thread review. **The changes are not yet reviewed.** The method is fixed after exp-a's proximity measurement. Touch current is limited to 10 µA (Akira's decision, below).

### Purpose
Turn the distance of a hand near an antenna into continuous MIDI, with no touch and no DC through the body.

### Methods
| Method | Content | Verdict |
|---|---|---|
| A. Resistive/capacitive I/Q (as exp-a) | kHz excitation, short electrode | 0.2–0.5 % change on long leads; measure a dedicated electrode in exp-a |
| **B. LC-resonance capacitance-to-digital (TI FDC2x1x)** | Reads the resonance shift at up to 28 bits | **First choice (reviewed as sound)** |
| C. Classic theremin | Two-oscillator beat | Unneeded if B suffices |

### FDC2x1x facts and what they change
- **No driven shield** (FDC1004 has one). A grounded plate behind the electrode strongly reduces sensitivity (TI SNOA940A). → Use short unshielded wiring and keep GND away from the electrode; if a driven shield is needed, build it with an external buffer and compare on the prototype.
- **Detection distance depends on electrode size**: square copper plate, ~1 cm² → 16 cm, 25 cm² → 30 cm, 81 cm² → 48 cm, 144 cm² → 60 cm (SNOA940A fig. 3, hand detectable). Distance for continuous pitch control should be shorter (guess). → Fix target distance and electrode size together (5×5 to 9×9 cm or larger).
- **Speed and resolution trade off**: 4.08 kSPS is for one channel. At full resolution one channel takes about 26 ms (two channels ≈19 Hz); 5 ms per channel (100 Hz for two) needs RCOUNT ≈12,500 (calculated). → Target 100 Hz and measure the resulting resolution on exp-d.
- **Reference clock**: an external clock (2–40 MHz) is recommended for accuracy. → Provide a CLKIN connection from an MCU clock output on exp-d and compare with the internal oscillator.
- For two electrodes the **FDC2212 (2 channels, WSON-12)** suffices; FDC2214 has 4 (WQFN-16); both are 4×4 mm leadless. I2C up to 400 kHz, supply 2.7–3.6 V.
- 14-bit CC: CC 20 (MSB) / CC 52 (LSB) per MIDI convention.

### Safety (review reflected; this section is not yet reviewed)
- Touch current is set by **electrode voltage × 2π × frequency × coupling capacitance**, not by the FDC drive current IDRIVE (the earlier "compute from the minimum IDRIVE and insulation capacitance" was wrong). Touching a bare electrode at 1.8 V, 1 MHz with 100 pF body capacitance gives about 1 mA peak (calculated).
- **Decided (Akira, 2026-12-11): same rule as touch16** — total over all electrodes ≤ 10 µA, body grounded, including a single fault. Two electrodes → 5 µA each. 10 µA is **counted as peak** (conservative, same as touch16; the review left this open, so change it if there is an objection).
- Rules of thumb (from the review): at 1.8 V and 1 MHz the series capacitance to the body must be ≤0.44 pF to keep 5 µA each; insulation alone gives about 75 µA even for 5×5 cm at 10 mm. At 100 kHz and 1.8 V, 4.4 pF each (2.2 pF for two in series); at 100 kHz and 1.2 V, a 5×5 cm electrode with 10 mm insulation gives exactly 5 µA.
- Design: **two series capacitors (C0G) between the electrode and the circuit guarantee the current by parts**; keep excitation **≤100 kHz**. Tabulate total current per single fault (shorted capacitor, insulation breakdown, frequency rise from an open resonant capacitor, amplitude rise) — not yet calculated.
- Consequence: under this rule TI's distance chart (MHz band) no longer applies and sensitivity drops to about 1/11 or less (assuming a 5 pF electrode). **Comparison with method A (exp-a's approach) matters more than before**; decide whether to keep method B after exp-a's proximity measurement. Add low-capacitance ESD protection.

### MIDI mapping and settings
Electrode 1 (pitch) → CC 20/52 (or note + pitch bend for continuous pitch); electrode 2 (volume) → CC 21. No-hand behaviour, distance calibration (baseline and maximum) and smoothing are set via ch1 custom CCs (same style as plant/touch16; no SysEx).

### Prototype exp-d
STM32F072 + FDC2212 (or 2214) + connectors for two electrodes; swappable inductor and capacitor (pick the resonance by measurement); external-clock wiring.

### Availability
FDC2214 is ACTIVE on ti.com; FDC2214RGHR at DigiKey about 7,100 in stock, 18-week lead time (search summary). A second source is checked in bom-sourcing.
