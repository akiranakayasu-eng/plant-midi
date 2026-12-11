[日本語](#日本語) | [English](#english)

## 日本語

部品の設計方針 v0.1（2026-12-11）。Fable 点検（DS9826・AN2606・AN4299・AN4310・AN4312・TLV9062・TPD4E05U06 の図表を画像で照合）の事実 7 件と主な推測を、各言語の「点検の反映」に書いた。`docs/design-policy.md` v1.1 の続き。状態: 案。**ここに書いた部品の数値はどれも未検証**で、データシートでの照合（別スレッドの Fable チェック）を通るまで KiCad に入れない。検索で確かめたのは「注記」の列だけ。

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
| 素肌のアース接点 | 別入力。抵抗式の試作用に ADC 入力も用意 | 案 | 電流の上限: 「3.3 µA 以下を部品で保証」は**抵抗式だけ**の条件。TSC は電極を VDD まで充電し、ST の直列抵抗例は 10 kΩ（AN4299）なので、容量式で素肌のアースを使うと 330 µA まで部品では止まらない。容量式の上限は 10 µA（2026-12-11 Akira さん決定、設計方針を参照） |
| コネクタ | ワニ口クリップ用の端子 16 本＋アース | 未選定 | 機械強度、線の長さと容量 |

### 試作の順番
1. exp-a（plant の測り方）: F072 100 ピン、DAC 励起、受信アンプ、光。電極と周波数を変えて測る。
2. exp-b（touch16 の測り方）: 同じ MCU で容量式（TSC）と抵抗式を並べる。
3. 結果を見てから rev A（plant・touch16 の 2 枚）を設計する。

### 点検の反映（v0.1）
事実（出典: DS9826、AN4299）:
1. 容量式の TSC は電流を部品で 3.3 µA に抑えられない（上の表）。素肌のアースを使う試作は抵抗式を先にし、容量式の電流上限は試作前に決める。
2. DAC（PA4・PA5）はバッファ ON で負荷 5 kΩ 以上・50 pF 以下・出力 0.2 V〜VDDA−0.2 V、OFF で出力インピーダンス最大 15 kΩ。DAC ピンに直接コンデンサを置かず、5 kΩ 以上の抵抗かオペアンプの能動フィルターを挟む。
3. DAC の 1 MS/s は 1 LSB ずつ動かす値で、フルスケール整定は最大 4 µs。100 kHz は保証の外なので、波形を試作で見る。
4. ADC を 1 Msps で使うには信号源が 0.4 kΩ 以下（サンプリング 7.5 周期で 5.9 kΩ、13.5 周期で 11.4 kΩ）。反エイリアス RC の R はこの表から決める。
5. PA4・PA5 は TSC 第 2 群と同じピン。plant の基板（DAC を使う）と touch16 の基板（DAC を使わない）、exp-a と exp-b は別基板にする。
6. ADC に入るピン 16 本のうち TSC と重ならないのは PC0〜PC4 の 5 本だけ。PC0 は負の注入電流 0 mA。抵抗式の入力は PC0〜PC4 を使うか、TSC のピンとアナログスイッチで切り替える。
7. TLV9062 の入力バイアス電流は標準 ±0.5 pA（25 °C）だけで最大値の保証はない（85 °C で約 10 pA）。保証値としては書かない。

設計の決め（点検の推測をそのまま採用。試作で確かめる）:
- touch16 の 16 本は第 4・5 群を避ける（ブートローダーの PA9・PA10・PB6・PB7 を空ける）。PA15 は固定の電位にする。
- 保護は、コネクタ側に TVS、MCU の近くに直列抵抗の順。
- plant は 1 MΩ ×2、touch は 330 kΩ ×2 の直列にする（1 本の短絡でも 10 µA 以下。499 kΩ ×2 は不十分だったので改めた。全体設計案 v0.1 を参照）。電極側にも TVS を置く。TVS のリークは最大 10 nA なので、「直流を流さない」は「10 nA 以下」と書く。
- DC カットは 1 MΩ との組で決める（1〜10 nF で遮断 16〜160 Hz）。
- VBUS の保護（TVS とヒューズ）は別部品。TPD4E05U06 の残り 2 チャンネルは CC1・CC2 に使える。
- アナログ電源は、別 LDO でなく同じ 3.3 V からビーズと LC で分ける（VDDA ≥ VDD の順序を外さないため）。
- 受信アンプは、非反転・1.65 V バイアスだと入力段の切り替わりに近い。反転型や電流入力型（接点 B を仮想接地にする形）も試作の候補に入れる。
- 抵抗の熱雑音（1 MΩ で約 129 nV/√Hz）がアンプの雑音より大きい。アンプを低雑音品にしても効かない。

未確認のまま: USB-C 仕様の本文、LCSC C713240、TEMT6000、1 MΩ 抵抗・フィルムコンデンサ・LDO・コネクタの個別品番。
この版は点検のあとで変えたので、点検済みではない。再度、別スレッドで見る。

### 次の段
この表を別スレッド（Fable）でデータシートと照合 → KiCad で exp-a・exp-b の回路設計（air-kicad の領分） → 別スレッドで回路を照合。

## English

Parts design policy v0.1 (2026-12-11). The seven factual findings and main guesses of the Fable review (figures and tables of DS9826, AN2606, AN4299, AN4310, AN4312, TLV9062, TPD4E05U06 checked as images) are in "Review incorporated" in each language. First written following `docs/design-policy.md` v1.1. Status: proposal. **No part value here is verified**; nothing goes into KiCad until a separate Fable review cross-checks the datasheets. Only the "note" column comes from searches.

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
| Skin ground contact | Separate input; an ADC input for resistive prototypes | Proposal | Current limit: "≤ 3.3 µA guaranteed by parts" holds for **resistive sensing only**. The TSC charges the electrode to VDD and ST's example series resistor is 10 kΩ (AN4299), so with capacitive sensing and a skin ground parts do not stop up to 330 µA. The capacitive limit is 10 µA (decided by Akira 2026-12-11; see the design policy) |
| Connectors | Terminals for 16 alligator-clip leads plus ground | Not chosen | Mechanical strength, lead length and capacitance |

### Prototype order
1. exp-a (plant measurement): 100-pin F072, DAC excitation, receive amplifier, light. Vary electrodes and frequency.
2. exp-b (touch16 measurement): same MCU, capacitive (TSC) and resistive side by side.
3. Design rev A (plant and touch16 boards) after the results.

### Review incorporated (v0.1)
Facts (sources: DS9826, AN4299):
1. Capacitive TSC cannot be held to 3.3 µA by parts (table above). Prototype the skin ground with resistive sensing first; decide the capacitive current limit before prototyping it.
2. The DAC (PA4, PA5) with buffer on needs a load of 5 kΩ or more, 50 pF or less, output 0.2 V to VDDA−0.2 V; with buffer off the output impedance is up to 15 kΩ. Never put a capacitor directly on the DAC pin; use a 5 kΩ-or-more resistor or an op-amp active filter.
3. The DAC's 1 MS/s is for 1-LSB steps; full-scale settling is up to 4 µs. 100 kHz is outside the guarantee, so check the waveform on the prototype.
4. The ADC at 1 Msps needs a source impedance of 0.4 kΩ or less (5.9 kΩ at 7.5 cycles, 11.4 kΩ at 13.5 cycles). Choose the anti-alias R from this table.
5. PA4 and PA5 are also TSC group 2. The plant board (uses DAC) and touch16 board (no DAC), and exp-a and exp-b, are separate boards.
6. Of the 16 ADC pins only PC0–PC4 do not overlap TSC pins. PC0 allows 0 mA negative injection. Resistive inputs use PC0–PC4 or switch TSC pins with an analog switch.
7. The TLV9062 input bias current is only a typical ±0.5 pA (25 °C) with no guaranteed maximum (about 10 pA at 85 °C). Do not cite it as guaranteed.

Design decisions (review guesses adopted as-is; to be confirmed on prototypes):
- touch16's 16 pins avoid groups 4 and 5 (keeps the bootloader pins PA9, PA10, PB6, PB7 free). Tie PA15 to a fixed level.
- Protection order: TVS at the connector, series resistor near the MCU.
- plant uses 2 × 1 MΩ and touch 2 × 330 kΩ in series (10 µA or less even with one shorted; 2 × 499 kΩ was insufficient and is corrected; see unified design v0.1). Also a TVS on the electrode side. TVS leakage is up to 10 nA, so "no DC current" is stated as "10 nA or less".
- The DC-blocking capacitor is chosen with the 1 MΩ (1–10 nF gives 16–160 Hz cutoff).
- VBUS protection (TVS and fuse) is a separate part. The two spare channels of TPD4E05U06 can serve CC1 and CC2.
- The analog supply is split from the same 3.3 V with a ferrite bead and LC, not a separate LDO (keeps VDDA ≥ VDD ordering).
- A non-inverting receive amplifier at 1.65 V bias is near the input-stage crossover. Add inverting and current-input (contact B held at virtual ground) variants to the prototype candidates.
- Resistor thermal noise (about 129 nV/√Hz for 1 MΩ) exceeds the amplifier's; a lower-noise amplifier does not help.

Still unverified: the USB-C specification text, LCSC C713240, TEMT6000, and the individual 1 MΩ resistor, film capacitor, LDO and connector part numbers.
This version changed after the review, so it is not reviewed; it goes to another separate check.

### Next
Cross-check this table against datasheets in a separate Fable thread → KiCad circuits for exp-a and exp-b (air-kicad's domain) → another separate check of the circuits.
