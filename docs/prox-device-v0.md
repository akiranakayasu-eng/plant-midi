# prox: 近接（テルミン的）デバイス 設計 v0 / proximity (theremin-like) device design v0

[日本語](#日本語) | [English](#english)

## 日本語

状態: 設計案 v0。実機・データシート照合は未了。exp-a の近接成分の測定結果を見て方式を確定してから試作 exp-d に進む。

### 目的
アンテナに近づけた手の距離（0〜数十 cm）を連続値で MIDI にする。触れず、体に直流を流さない。

### 方式の比較
| 方式 | 中身 | 長所 | 短所・未確認 |
|---|---|---|---|
| A. 抵抗・容量の I/Q（exp-a と同じ測り方） | 短いシールド付き電極に kHz の励起 | 回路が plant と共通で、部品が少ない | 近接の変化が 0.2〜0.5 %（長い線）。専用の短い電極でどこまで稼げるか未測定 |
| **B. LC 共振の容量デジタル変換（TI FDC2112/2114/2212/2214）** | アンテナ＋インダクタの共振周波数の変化を 28 ビットで読む | 励起 10 kHz〜10 MHz、最大 13.3 ksps（2112/2114）か 4.08 ksps（2212/2214）、4 チャンネルまで（[TI データシート](https://www.ti.com/document-viewer/FDC2212/datasheet/mechanical_packaging_and_orderable_information)の検索要約）。I2C。ピッチ・音量の 2 本の電極に使える | シールド駆動・I2C の詳細・入手性・ライセンスは未確認。LC の部品選びと配線容量の影響を試作で測る |
| C. 古典テルミン（LC 発振器のうなり） | 2 発振器のヘテロダイン | 反応が速い、音が連続 | アナログ調整が難しく、MIDI 化に周波数カウンタが要る。方式 B で足りれば不要 |

### 暫定の推し
**方式 B（FDC2214 級）を第一候補**。理由: 空中の手の距離という目的に対して感度の余裕が最も大きい見込みで、I2C のデジタル値がそのまま MIDI に載る。ただし、方式 A の近接測定（exp-a）で十分なら部品が減るので、exp-a の測定結果を見てから決める。（この見込みは推測。実測前。）

### 安全
体に直流を流さない（容量結合のみ、MHz 帯の変位電流）。設計の上限は plant・touch16 と同じ扱いで、電極に流れる電流を計算して書く（未計算）。

### MIDI への割り付け（案）
- 電極 1（ピッチ）→ CC 20（14 ビットにするなら CC 20/52）、または MIDI ノート＋ピッチベンド（連続ピッチ用）。電極 2（音量）→ CC 21。
- 手が無いときの値（保持／0）、近づく距離の校正（ベースラインと最大）、平滑は設定ページで。

### 試作 exp-d（依頼書は別途）
STM32F072（共通）＋ FDC2214（または 2114）＋ アンテナ 2 本用のコネクター＋シールド。インダクタ・コンデンサを差し替えられる形（共振周波数を測定で選ぶ）。

### 未確認・要確認
FDC2x1x の詳細（シールド、I2C、入手）、LC 値の選び方、環境（手以外・人の動き）の影響、既存のテルミン系作例との比較。

## English

Status: design v0. Not hardware-tested or datasheet-checked. The method is fixed after exp-a's proximity measurement; then prototype exp-d.

### Purpose
Turn the distance of a hand near an antenna (0 to tens of cm) into continuous MIDI, with no touch and no DC through the body.

### Method comparison
| Method | Content | Pro | Con / unverified |
|---|---|---|---|
| A. Resistive/capacitive I/Q (as exp-a) | kHz excitation on a short shielded electrode | Shares circuit with plant; few parts | Proximity change is only 0.2–0.5 % on long leads; short dedicated electrode not yet measured |
| **B. LC-resonance capacitance-to-digital (TI FDC2112/2114/2212/2214)** | Reads the resonance shift of antenna + inductor at up to 28 bits | Excitation 10 kHz–10 MHz, up to 13.3 ksps (2112/2114) or 4.08 ksps (2212/2214), up to 4 channels ([TI datasheet](https://www.ti.com/document-viewer/FDC2212/datasheet/mechanical_packaging_and_orderable_information), search summary). I2C. Two electrodes for pitch and volume | Shield drive, I2C details, availability and licence unverified. LC parts and lead capacitance need a prototype |
| C. Classic theremin (LC oscillator beat) | Two-oscillator heterodyne | Fast, continuous | Hard analog tuning; needs a frequency counter for MIDI; unnecessary if B suffices |

### Provisional pick
**Method B (FDC2214 class) first.** It likely has the most sensitivity margin for hand distance in the air and its I2C values go straight to MIDI. If exp-a's proximity measurement is enough, A saves parts, so decide after exp-a. (This is a guess before any measurement.)

### Safety
No DC through the body (capacitive coupling only, MHz displacement current). The same treatment as plant/touch16 applies: calculate and document the electrode current (not yet calculated).

### MIDI mapping (proposal)
Electrode 1 (pitch) → CC 20 (CC 20/52 for 14 bits) or note + pitch bend for continuous pitch; electrode 2 (volume) → CC 21. Behaviour with no hand (hold/zero), range calibration (baseline and maximum) and smoothing on the settings page.

### Prototype exp-d (request written separately)
STM32F072 (shared) + FDC2214 (or 2114) + connectors for two antennas + shield; inductor and capacitor swappable (pick the resonance by measurement).

### Unverified
FDC2x1x details (shield, I2C, stock), choice of LC values, influence of other bodies and surroundings, comparison with existing theremin-type builds.
