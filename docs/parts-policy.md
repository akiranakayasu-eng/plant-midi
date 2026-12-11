[日本語](#日本語) | [English](#english)

## 日本語

部品の設計方針 v0（2026-12-11）。`docs/design-policy.md` v1.1 の続き。状態: 案。**ここに書いた部品の数値はどれも未検証**で、データシートでの照合（別スレッドの Fable チェック）を通るまで KiCad に入れない。検索で確かめたのは「注記」の列だけ。

### 共通ブロック（plant・touch16）
| ブロック | 候補 | 注記（2026-12-11 の検索） | 照合すること |
| --- | --- | --- | --- |
| MCU | STM32F072VBT6（LQFP100） | LCSC C713240、DigiKey 497-14643-ND に在庫あり。価格・在庫は日々変わる | DS9826 のピン表で TSC・DAC・ADC・USB の割り当て |
| USB コネクタ | USB-C 受け口（USB 2.0 用 16 ピン）＋ CC に 5.1 kΩ ×2 | — | USB-C 仕様の CC 抵抗の値、シールドの接続 |
| USB の ESD | 低容量の TVS アレイ（候補 TPD4E05U06、TI） | データシートで I/O 容量 約 0.5 pF、IEC 61000-4-2 レベル 4（±12 kV 接触）。USB-C や TSC での用途は記載なし | USB 2.0 の D+/D− に使える容量か、VBUS の保護は別に要るか |
| 3.3 V 電源 | LDO（候補は 5 V → 3.3 V の低ノイズ品）。アナログ用は別 LDO か LC フィルター | 品番は未選定 | 入出力電圧差、ノイズ、電流（USB 500 mA 以下） |
| デバッグ | SWD（Tag-Connect などのパッド）。DFU は内蔵ブートローダー | — | BOOT0 の引き方、DFU に入る手順（DS9826 3.3 節） |
| 水晶 | 使わない（HSI48＋USB の SOF 調整） | 点検で確認済み（DS9826 3.21 節） | — |

### plant 専用
| ブロック | 候補 | 注記 | 照合すること |
| --- | --- | --- | --- |
| 励起 | MCU の DAC → 2 次ローパス → 直列 1 MΩ → DC カット用フィルムコンデンサ → 接点 A | 電流上限は 3.3 V ÷ 1 MΩ = 3.3 µA | DAC の出力インピーダンス・バッファ要否、コンデンサの容量と周波数、1 MΩ 抵抗の定格電圧・ノイズ |
| 受信 | 接点 B → 低バイアス電流のオペアンプ（候補 TLV9062、CMOS 入力）→ 反エイリアス RC → ADC | TI の資料で入力バイアス電流 0.5 pA（フォーラムの記述、データシートでの確認が要る）。JFET 入力ではない | バイアス電流の保証値、3.3 V でのレール・ツー・レール入出力、ガードリングの要否 |
| 直流バイアス | VREF/2 を高抵抗（10 MΩ 級）で接点 B に与える | 案 | 抵抗の温度・リーク、基板表面のリーク（洗浄・コーティング） |
| 光 | フォトトランジスタ＋負荷抵抗（候補 TEMT6000 系）、または フォトダイオード＋電流入力アンプ | 品番は未確認 | 感度、暗電流、ADC の範囲 |
| 電極 | 接点は 2 つ。材質は試作で選ぶ（ステンレス、金めっきなど） | 未決 | 植物へ与える傷、導電性 |

### touch16 専用
| ブロック | 候補 | 注記 | 照合すること |
| --- | --- | --- | --- |
| タッチ入力 16 本 | F072 100 ピンの TSC（22 本使える）。群ごとにサンプリングコンデンサ | TSC は 1 群 4 本（コンデンサ 1＋最大 3 チャンネル） | ピン表から 16 本を選ぶ（USB の PA11/PA12 は除く）。群ごとのコンデンサ値（ST のタッチ検出の応用ノート AN4299、AN4310 などを読む） |
| ピンごとの保護 | 低容量の TVS＋直列抵抗 | 数値は未確認 | 容量が感度に与える影響、直列抵抗の値 |
| 素肌のアース接点 | 別入力。抵抗式の試作用に ADC 入力も用意 | 案 | 微小電流の上限（3.3 µA 以下を部品で保証） |
| コネクタ | ワニ口クリップ用の端子 16 本＋アース | 未選定 | 機械強度、線の長さと容量 |

### 試作の順番
1. exp-a（plant の測り方）: F072 100 ピン、DAC 励起、受信アンプ、光。電極と周波数を変えて測る。
2. exp-b（touch16 の測り方）: 同じ MCU で容量式（TSC）と抵抗式を並べる。
3. 結果を見てから rev A（plant・touch16 の 2 枚）を設計する。

### 次の段
この表を別スレッド（Fable）でデータシートと照合 → KiCad で exp-a・exp-b の回路設計（air-kicad の領分） → 別スレッドで回路を照合。

## English

Parts design policy v0 (2026-12-11), following `docs/design-policy.md` v1.1. Status: proposal. **No part value here is verified**; nothing goes into KiCad until a separate Fable review cross-checks the datasheets. Only the "note" column comes from searches.

### Shared blocks (plant, touch16)
| Block | Candidate | Note (search of 2026-12-11) | To check |
| --- | --- | --- | --- |
| MCU | STM32F072VBT6 (LQFP100) | In stock at LCSC C713240 and DigiKey 497-14643-ND; price and stock change daily | DS9826 pin table: TSC, DAC, ADC, USB assignment |
| USB connector | USB-C receptacle (16-pin USB 2.0) with two 5.1 kΩ CC resistors | — | CC resistor value per the USB-C spec, shield connection |
| USB ESD | Low-capacitance TVS array (candidate TPD4E05U06, TI) | Datasheet: about 0.5 pF I/O capacitance, IEC 61000-4-2 level 4 (±12 kV contact); no USB-C or touch-sensing use is stated | Capacitance suits USB 2.0 D+/D−; whether VBUS needs separate protection |
| 3.3 V supply | LDO (a low-noise 5 V to 3.3 V part, not chosen). Analog rail from a separate LDO or an LC filter | No part selected | Dropout, noise, current (USB ≤ 500 mA) |
| Debug | SWD (Tag-Connect-style pads). DFU via built-in bootloader | — | BOOT0 handling, how to enter DFU (DS9826 §3.3) |
| Crystal | None (HSI48 + USB SOF trimming) | Confirmed in the review (DS9826 §3.21) | — |

### plant only
| Block | Candidate | Note | To check |
| --- | --- | --- | --- |
| Excitation | MCU DAC → 2nd-order low-pass → 1 MΩ series → DC-blocking film capacitor → contact A | Current limit 3.3 V ÷ 1 MΩ = 3.3 µA | DAC output impedance and buffer need, capacitor value vs frequency, 1 MΩ resistor voltage rating and noise |
| Receive | Contact B → low-bias-current op-amp (candidate TLV9062, CMOS input) → anti-alias RC → ADC | A TI forum thread cites 0.5 pA input bias current (needs datasheet confirmation); not JFET-input | Guaranteed bias current, rail-to-rail at 3.3 V, need for a guard ring |
| DC bias | Mid-rail (VREF/2) through a high resistor (~10 MΩ) to contact B | Proposal | Resistor leakage over temperature, board-surface leakage (cleaning, coating) |
| Light | Phototransistor + load resistor (TEMT6000-class), or photodiode + current-input amplifier | Part number unverified | Sensitivity, dark current, ADC range |
| Electrodes | Two contacts; material chosen on the prototype (stainless steel, gold plating, ...) | Open | Harm to plants, conductivity |

### touch16 only
| Block | Candidate | Note | To check |
| --- | --- | --- | --- |
| 16 touch inputs | F072 100-pin TSC (22 usable), one sampling capacitor per group | A TSC group has 4 pins (1 capacitor + up to 3 channels) | Pick 16 from the pin table (excluding USB PA11/PA12); per-group capacitor values (ST touch-sensing notes AN4299, AN4310) |
| Per-pin protection | Low-capacitance TVS + series resistor | Values unverified | Effect of capacitance on sensitivity, series resistor value |
| Skin ground contact | Separate input; an ADC input for resistive prototypes | Proposal | Current limit (≤ 3.3 µA guaranteed by parts) |
| Connectors | Terminals for 16 alligator-clip leads plus ground | Not chosen | Mechanical strength, lead length and capacitance |

### Prototype order
1. exp-a (plant measurement): 100-pin F072, DAC excitation, receive amplifier, light. Vary electrodes and frequency.
2. exp-b (touch16 measurement): same MCU, capacitive (TSC) and resistive side by side.
3. Design rev A (plant and touch16 boards) after the results.

### Next
Cross-check this table against datasheets in a separate Fable thread → KiCad circuits for exp-a and exp-b (air-kicad's domain) → another separate check of the circuits.
