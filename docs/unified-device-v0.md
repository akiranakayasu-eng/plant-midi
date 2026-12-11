[日本語](#日本語) | [English](#english)

## 日本語

接触・非接触・空中操作を 1 台にまとめる全体設計案 v0（2026-12-11）。状態: 案。数値は未検証で、別スレッドの Fable チェックを通るまで確定しない。事実（出典あり）、推測、未調査を分けて書く。

### 1. 解釈と前提
- 目的は、植物・触れる物・手の近づき・空中の動きを、1 つの機器で音楽の入力にすること。機能によっては複数機器でもよいが、可能なら 1 台にして切り替える（Akira さん 2026-12-11）。
- 自作（フルスクラッチ）は、基板・回路・ファームを自分で作ること。部品（チップ、センサーモジュール）は使ってよい。既製品は買わず、比較対象にだけ使う。
- 触れる経路の電流は、touch16 の素肌で 10 µA 以下、plant で 3.3 µA 以下（決定済み）。

### 2. 先行例の整理（調べた範囲）
| 系統 | 例 | 何を測るか | 出典・注記 |
| --- | --- | --- | --- |
| 植物の生体電気 | Biotron、MIDI Sprout、Biodata MIDI、MidiLeaf | 植物の抵抗・容量・わずかな誘導。手の近づきにも反応 | [biotron-firmware](https://github.com/Playtronica/biotron-firmware)（「テルミンのように」と自己説明）、[MIDI Sprout](https://radio.wpsu.org/post/midi-sprout-helps-plants-play-music-0)、[MidiLeaf](https://github.com/rnd7/midileaf) |
| 体を通る接触（導電式） | Playtron、Freqtric Drums | 触れた物・肌の導電。体が回路を閉じる | [物理のページ](https://help.playtronica.com/physics)、[Freqtric Drums](https://freqtric.com/papers/p12-baba.pdf)（皮膚抵抗・EDA、電流値は記載なし） |
| 容量式の接触 | Touch Board（MPR121 の 12 本） | 電極の容量変化 | [Touch Board](https://core-electronics.com.au/bare-conductive-touch-board-11865.html)（販売終了） |
| 周波数掃引（接触の種類まで） | Touché | 周波数ごとの応答の形。植物にも使われた | [NIME 2014](https://nime.org/proc/nime2014_chonigman/)、[GitHub の例](https://github.com/sofian/touche) |
| 近接の電界（空中） | MGC3130 | 1 送信・5 受信、感度 1 fF 未満、範囲 0〜15 cm（資料により 10 cm）、I2C、200 位置/秒 | [Microchip](https://www.microchip.com/en-us/products/touch-and-gesture/3d-gestures)（供給状況は未確認） |
| 空中の距離 | VL53L5CX（ToF） | 8×8 ゾーン、各ゾーン最大約 4 m、最大 60 Hz、視野 63° | [ST の製品ページ](https://st.com/en/product/vl53l5cx.html) |
| 空中のレーダー | BGT60TR13C（60 GHz） | 小型パッケージ、ジェスチャーが想定用途 | [RS の販売ページ](https://uk.rs-online.com/web/p/sensor-development-tools/2500908?gb=s)（Infineon の資料は未確認） |
| 未調査 | Sensel、Ultraleap・Leap Motion、MaKey MaKey、超音波 | — | 次の段で調べる |

### 3. 全体設計の提案: 共通の測り方で全部を扱う
**共通の考え方（推測）**: 各入力に小さな正弦波を直列高抵抗越しに流し、返りの振幅と位相を同期検波（ロックイン）で読む。周波数を掃引すると、抵抗（触れる・植物）と容量（近づく手）が応答の形で分かれる（Touché と同じ系統）。1 つのフロントエンドで次を扱える。
1. plant: 接点 2 つ（植物の抵抗・容量）。
2. touch: 16 本の導電接触（抵抗式を主、容量式を比較）。
3. proximity: 同じ電極に近づく手（テルミン式の連続値）。
4. gesture（空中）: 追加モジュール（I2C）の ToF やレーダー。MGC3130 は部品候補だが、自作の電界方式と比較する。

**1 台にまとめる構成案**
- コア: STM32F072（100 ピン）。USB-C、DAC 励起、ADC、ブートローダー DFU。
- 入力 16 本: アナログマルチプレクサ付きの励起・受信。1 本ごとの直列抵抗で電流を部品で制限（plant は 3.3 µA、素肌は 10 µA 以下。チャンネルごとに別の抵抗にするか、電流の少ない側にそろえる）。
- 拡張口: I2C と SPI（ToF、レーダー、MGC3130 の追加）。
- モード: Plant／Touch／Proximity／Gesture をプロファイルとして持ち、MIDI のポート（仮想ケーブル）ごとに出力。切り替えは設定ページ（Web MIDI）、本体のスイッチ、CC。
- 1 台にまとめられない場合の逃げ道: 入力 16 本の基板（plant・touch・proximity）と、空中の拡張基板の 2 枚構成。

**懸念（試作で確かめる）**: (a) 16 チャンネルを周波数掃引しつつ 100 Hz 以上で更新できるか（1 チャンネルの積分時間と、マルチプレクサ・ADC の速度）。(b) 搬送波が 1 kHz 以上なら 50/60 Hz のハムは復調帯域の外のはずだが、初段の飽和を避けられるか（Fable 点検では、50 Hz の読み出しで 100 ms 以上の積分が必要としていた。搬送波方式では別の見積もりになる）。(c) 長いワニ口線の容量（数十〜数百 pF）。(d) 10 µA 制限の直列抵抗（330 kΩ 以上）と感度の両立。

### 4. PC への送信方式（インターフェース・プロトコル）
事実: MIDI 2.0 は MIDI 1.0 を拡張し、UMP という 32 ビット単位のパケットで高分解能と時刻情報を持つ。Linux は USB MIDI の UMP をネイティブに扱える（[Linux カーネル文書](https://docs.kernel.org/6.8/sound/designs/midi-2.0.html)、版が古い可能性あり）。OSC は通常 IP ネットワーク上で送る。
推測（出典なし。Fable チェックで確認）:
| 方式 | 長所 | 短所 | 位置づけ |
| --- | --- | --- | --- |
| USB MIDI 1.0（クラス準拠） | ドライバー不要、DAW・Web MIDI がそのまま使える | 分解能 7 ビット（14 ビットは CC の組） | **第一**。実装済みの仕様がある |
| MPE（MIDI 1.0 の上の規約） | ノートごとにチャンネルを分けて、押し・ずれ・高さを連続値で送る | 対応ソフトを選ぶ | 空中の手の位置など連続値に向く。第一と同時に出せる |
| USB MIDI 2.0（UMP） | 高分解能、時刻付き、双方向の機能確認 | OS・DAW の対応がまだ限られる | 第二。MIDI 1.0 と同じ機器で両対応にできるか要確認 |
| 生データ用の USB（CDC など） | 掃引の応答の全体を PC で解析できる（調整・学習用） | 専用ソフトが要る | 開発・校正用に併設 |
| BLE MIDI／Wi-Fi の OSC | 無線 | 遅延・安定性。MCU が違う | 将来。別の無線拡張で |
推奨: USB MIDI 1.0 を土台に、MPE と複数の仮想ケーブルでモードを分け、設定は SysEx か CC、校正用に生データのチャンネルを足す。UMP（MIDI 2.0）は、USB の記述子で両対応にできるかを確かめたうえで足す。

### 5. 進め方
1. この案を別スレッド（Fable）でチェック。
2. 未調査の先行例（Sensel、Ultraleap、MaKey MaKey、超音波）と、MGC3130 の供給状況、MIDI 2.0 の USB 記述子を調べる。
3. exp-a・exp-b に周波数掃引と 16 本の多重化を足せるか、air-kicad に伝える。
4. 設計方針と部品方針を、この案に合わせて改版する。

## English

Unified design proposal v0 (2026-12-11) combining contact, non-contact and mid-air input in one device. Status: proposal. Numbers are unverified and not final until a separate Fable review. Facts (with sources), guesses and unsurveyed items are kept apart.

### 1. Interpretation and assumptions
- Goal: use plants, touchable objects, approaching hands and mid-air motion as music input in one device. Several devices are acceptable by function, but one switchable device is preferred (Akira, 2026-12-11).
- "From scratch" means board, circuit and firmware are original; parts (chips, sensor modules) may be used. Finished products are never bought, only used as benchmarks.
- Current through the contact path: 10 µA or less through bare skin for touch16, 3.3 µA or less for plant (decided).

### 2. Prior art (what was surveyed)
See the table in the Japanese section; the sources are linked there. Not yet surveyed: Sensel, Ultraleap/Leap Motion, MaKey MaKey, ultrasonic.

### 3. Proposal: one measurement method for everything
**Idea (guess)**: drive each input with a small sine wave through a high series resistor and read amplitude and phase of the return with lock-in detection. Sweeping frequency separates resistive effects (touch, plant) from capacitive ones (approaching hand) by the shape of the response (the Touché family). One front end then covers: plant (two contacts), touch (16 conductive contacts, resistive primary, capacitive for comparison), proximity (a hand approaching the same electrodes, theremin-like continuous values) and gesture (an I2C module with ToF or radar; MGC3130 is a part candidate, to be compared with a self-built electric-field method).

**One-device layout**
- Core: STM32F072 (100-pin), USB-C, DAC excitation, ADC, DFU bootloader.
- 16 inputs: excitation and receive through an analog multiplexer; per-channel series resistors limit current by parts (3.3 µA for plant, 10 µA or less for skin; either separate resistors per channel or the lower limit everywhere).
- Expansion port: I2C and SPI (ToF, radar, MGC3130).
- Modes: Plant / Touch / Proximity / Gesture profiles, each on its own MIDI port (virtual cable). Switched from the Web MIDI settings page, a switch on the device, or CC.
- Fallback if one board cannot do it all: a 16-input board (plant, touch, proximity) plus a mid-air expansion board.

**Concerns (to confirm on prototypes)**: (a) whether 16 channels can be swept and updated at 100 Hz or more (integration time per channel, multiplexer and ADC speed); (b) with a carrier of 1 kHz or more, 50/60 Hz hum should fall outside the demodulation band, but avoiding first-stage saturation matters (the Fable review asked for 100 ms or more integration for a 50 Hz readout; a carrier-based method needs its own estimate); (c) capacitance of long alligator leads (tens to hundreds of pF); (d) reconciling the 10 µA limit (330 kΩ or more in series) with sensitivity.

### 4. Link to the PC (interface and protocol)
Facts: MIDI 2.0 extends MIDI 1.0 with UMP, 32-bit-aligned packets that carry higher resolution and timing; Linux handles USB MIDI UMP natively ([Linux kernel docs](https://docs.kernel.org/6.8/sound/designs/midi-2.0.html), possibly dated). OSC normally runs over IP networks.
Guesses (no source; the Fable review should check): see the table in the Japanese section. Recommendation: USB MIDI 1.0 as the base, MPE and multiple virtual cables to separate modes, settings via SysEx or CC, a raw-data channel for calibration. Add UMP (MIDI 2.0) after confirming a USB descriptor can offer both.

### 5. Next
1. Separate Fable review of this proposal.
2. Survey the unsurveyed prior art, MGC3130 availability and the MIDI 2.0 USB descriptors.
3. Tell air-kicad whether exp-a and exp-b can add a frequency sweep and 16-way multiplexing.
4. Revise the design and parts policies to match.
