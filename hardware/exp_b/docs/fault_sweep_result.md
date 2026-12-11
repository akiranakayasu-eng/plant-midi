# 抵抗 1 本の開放・短絡の総当たり / Single-resistor open/short sweep (exp-b)

全端子の合計電流（µA）。上限 10 µA。`python3 fault_sweep.py` の出力。計算で、実測ではない。
Total current through all electrodes in µA (limit 10 µA), output of `python3 fault_sweep.py`. Calculated, not measured. Table columns: resistor / worst case when open / worst case when shorted (jumper setting).

故障なし (PWM が High に張り付き): A 5.91, B 3.88, MIX 6.29, MIX2 3.51, TSC-A 4.81, TSC-B 5.19

| 抵抗 | 開放の最悪 µA (つなぎ方) | 短絡の最悪 µA (つなぎ方) |
| --- | --- | --- |
| R1 USB CC | 6.29 (MIX) | 6.29 (MIX) |
| R2 USB CC | 6.29 (MIX) | 6.29 (MIX) |
| R3 USB シールド | 6.29 (MIX) | 6.29 (MIX) |
| R4 電源 LED | 6.29 (MIX) | 6.29 (MIX) |
| R5 BOOT0 | 6.29 (MIX) | 6.29 (MIX) |
| R6 プルアップ | 6.29 (MIX) | 6.29 (MIX) |
| R7 プルアップ | 6.29 (MIX) | 6.29 (MIX) |
| R8 状態 LED | 6.29 (MIX) | 6.29 (MIX) |
| R10 励起の減衰 | 4.81 (TSC-A) | 8.72 (MIX) |
| R11 フィルター (SK1-SK2) | 4.81 (TSC-A) | 6.35 (MIX) |
| R12 VMID の上側 | 6.29 (MIX) | 6.43 (MIX2) |
| R13 VMID の下側 | 6.29 (MIX) | 6.29 (MIX) |
| R14 素肌の直列 | 5.44 (A) | 7.14 (MIX) |
| R15 素肌の直列 | 5.44 (A) | 7.14 (MIX) |
| R16 励起の減衰 | 4.81 (TSC-A) | 8.72 (MIX) |
| R17 励起の減衰 | 4.81 (TSC-A) | 8.72 (MIX) |
| R18 励起の下側 | 8.68 (MIX) | 4.81 (TSC-A) |
| R19 VMID の上側 | 6.29 (MIX) | 6.43 (MIX2) |
| R20 励起の下側 | 8.68 (MIX) | 4.81 (TSC-A) |
| R21 励起の下側 | 8.68 (MIX) | 4.81 (TSC-A) |
| R22 VMID の下側 | 6.29 (MIX) | 6.29 (MIX) |
| R23 VMID の下側 | 6.29 (MIX) | 6.29 (MIX) |
| R24 U4A 入力-GND | 6.42 (MIX) | 4.81 (TSC-A) |
| R101-R116 電極の直列 (端子側) | 5.95 (MIX) | 6.37 (MIX) |
| R121-R136 電極の直列 (内側) | 5.95 (MIX) | 6.37 (MIX) |
| R141-R156 電極のバイアス 1M | 5.95 (MIX) | 6.80 (MIX) |
| R161-R176 バッファ出力 100 | 6.29 (MIX) | 6.29 (MIX) |
| R201 TSC の直列 | 6.29 (MIX) | 9.53 (TSC-B) |
| R202 TSC の直列 | 6.29 (MIX) | 9.53 (TSC-B) |

抵抗 89 本 x 開放・短絡。全体の最悪 9.53 µA (R202 short TSC-B)
