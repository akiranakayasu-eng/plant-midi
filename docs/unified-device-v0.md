[日本語](#日本語) | [English](#english)

## 日本語

接触・非接触・空中操作を 1 台にまとめる全体設計案 v0.2（2026-12-11、機能ごとに別デバイスに決定）。別スレッドの Fable 点検（USB-IF、Linux、TinyUSB、Microchip DS40001667E、ST DS13754、Infineon、NIME 2014、MaKey MaKey の回路図などを読んだ）の事実と計算の推測を、「点検の反映」に書いた。状態: 案。数値は未検証で、別スレッドの Fable チェックを通るまで確定しない。事実（出典あり）、推測、未調査を分けて書く。

### 決定（2026-12-11 Akira さん）: 機能ごとに別デバイス
1 台にまとめず、機能ごとの別デバイスにする。1 台案は、干渉・電流制限の違い・ピンと CPU の余裕・1 か所の不具合が全体に響くリスクがあるため見送る（下の 1 台案は、将来の選択肢として残す）。
| デバイス | 役割 | 状態 |
| --- | --- | --- |
| plant | 植物 1 本（＋光）。接点 2 つ、励起 0.5〜2 kHz の I/Q。電流 3.3 µA 以下（1 MΩ ×2） | 試作 exp-a から |
| touch16 | 触れる物 16 本。常時励起＋電極ごとのバッファ＋ADC スキャン、抵抗式（I/Q）を主。電流 10 µA 以下（330 kΩ ×2） | 試作 exp-b から |
| air | 空中の手の位置。ToF（VL53L5CX、8×8、60 Hz）を部品として使う小さな基板 | 部品のみで作れるので、plant・touch16 の次に置く |
| prox | 近づく手の連続値（テルミン式）。短い固定のシールド付き電極専用 | exp-a・exp-b の測定で近接の感度を確かめてから |
共通の土台: 同じ MCU 系（STM32）、USB MIDI の共通コード（記述子、設定の保存、CC・SysEx）、Web MIDI の設定ページ、KiCad の部品ライブラリとアナログ I/Q のブロック。PC には、デバイスごとに別の MIDI 機器として見える（モード切替は要らない）。順番の入れ替えは最終性能に影響しないので、私が決めた。

### 1. 解釈と前提
- 目的は、植物・触れる物・手の近づき・空中の動きを、1 つの機器で音楽の入力にすること。機能によっては複数機器でもよいが、可能なら 1 台にして切り替える（Akira さん 2026-12-11）。
- 自作（フルスクラッチ）は、基板・回路・ファームを自分で作ること。部品（チップ、センサーモジュール）は使ってよい。既製品は買わず、比較対象にだけ使う。
- 触れる経路の電流は、touch16 の素肌で 10 µA 以下、plant で 3.3 µA 以下（決定済み）。

### 2. 先行例の整理（調べた範囲）
| 系統 | 例 | 何を測るか | 出典・注記 |
| --- | --- | --- | --- |
| 植物の生体電気 | Biotron、MIDI Sprout、Biodata MIDI、MidiLeaf | 植物の抵抗・容量・わずかな誘導。手の近づきにも反応 | [biotron-firmware](https://github.com/Playtronica/biotron-firmware)（「テルミンのように」と自己説明）、[MIDI Sprout](https://radio.wpsu.org/post/midi-sprout-helps-plants-play-music-0)、[MidiLeaf](https://github.com/rnd7/midileaf) |
| 体を通る接触（導電式） | Playtron、Freqtric Drums | 触れた物・肌の導電。体が回路を閉じる | [安全ページ](https://help.playtronica.com/professionals/safety/)（「小さな電流を体に通す」、数値なし）、[接地のページ](https://help.playtronica.com/sound/grounding/)、[Freqtric Drums](https://freqtric.com/papers/p12-baba.pdf)（皮膚抵抗・EDA、電流値は記載なし） |
| 容量式の接触 | Touch Board（MPR121 の 12 本） | 電極の容量変化 | [Touch Board](https://core-electronics.com.au/bare-conductive-touch-board-11865.html)（販売終了） |
| 周波数掃引（接触の種類まで） | Touché（Sato・Poupyrev・Harrison、CHI 2012。1 kHz〜3.5 MHz）。Arduino と受動部品で作った例（Honigman ほか、NIME 2014）、[GitHub の例](https://github.com/sofian/touche) | LC 共振回路と MHz 帯の応答の山の動き。NIME 2014 の例は植物（Cultivating Frequencies）にも使った | [NIME 2014](https://nime.org/proc/nime2014_chonigman/)（Touché 本体の論文は未読） |
| 近接の電界（空中） | MGC3130 | 1 送信・5 受信、感度 1 fF 未満、範囲 0〜10 cm、搬送波 44〜115 kHz、I2C、200 位置/秒 | [Microchip](https://www.microchip.com/en-us/products/touch-and-gesture/3d-gestures)（製品ページは In Production と検索結果にある。在庫・納期は未確認） |
| 空中の距離 | VL53L5CX（ToF） | 8×8 ゾーン、各ゾーン 2〜400 cm、最大 60 Hz、視野は対角 65° | [ST の製品ページ](https://st.com/en/product/vl53l5cx.html) |
| 空中のレーダー | BGT60TR13C（60 GHz） | **製造終了**（Infineon のページ）。検出は 0.2 m 以上で手元の操作に向かない | 候補から外す。後継は未調査 |
| 直流の高抵抗スイッチ | Makey Makey | 18 入力、22 MΩ のプルアップ（約 0.23 µA）、24 サンプルの窓 | sparkfun/MaKeyMaKey の回路図とファーム（SparkFun 版は販売終了） |
| カメラ | Ultraleap（Leap Motion Controller 2） | 赤外線カメラで手の骨格、10〜110 cm | 製品ページ（計算は PC 側。自作の範囲外） |
| 圧力の板 | Sensel Morph | 接触面の圧力分布 | 製造終了の告知（検索結果。公式ページ未読） |
| 未調査 | 超音波 | — | 次の段で調べる |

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

### 点検の反映（v0.1）
事実（Fable 点検。出典は共有フォルダの点検結果ファイル）:
1. Touché 本体は CHI 2012（LC 共振、MHz 帯）。NIME 2014 は別の例。本案の「高抵抗越しに 1〜100 kHz」とは回路も帯域も違うので、「Touché と同じ系統」は撤回する。
2. BGT60TR13C は製造終了で、最小検出 0.2 m。MGC3130 は 0〜10 cm で搬送波 44〜115 kHz（本体の励起帯と重なる）。VL53L5CX は対角 65°。空中の第一候補は ToF（VL53L5CX）にする。
3. F072 は DAC 出力 PA4 が ADC 入力と同じピンなので、16 本の直読みと DAC 励起は両立しない。外付けのマルチプレクサかバッファが要る。
4. USB MIDI 2.0 は、代替設定 0 に MIDI 1.0（bcdMSC 0x0100）、代替設定 1 に 2.0（0x0200）を置く両対応を規格が求めている（3.1.1 節）。TinyUSB の master にその作りのドライバーがある（リリース版と F072 での動作は未確認）。Linux は既定で代替設定 1。Web MIDI は UMP 非対応なので、設定ページは代替設定 0 側で動かす。
5. USB MIDI 1.0 の仮想ケーブルは 16 本まで。

計算による推測（試作で確かめる）と、それに基づく設計の決め:
- 高抵抗と線の容量は 1 次 RC なので、掃引しても情報は増えない。**周波数は 1〜3 点の I/Q で足りる**。10 µA 用の抵抗では遮断が 0.8〜4.8 kHz なので、実用は 1〜10 kHz（100 kHz は使えない）。掃引は皮膚・植物の調査用（生データのチャンネル）に残す。
- 触れる検出は、**全電極を常時励起し、電極ごとにバッファを置いて ADC をスキャン**する形にする（1 本ずつ切り替える方式は 16 本×100 Hz で成り立たない）。搬送波は 2〜10 kHz、積分 10 ms。ADC の入口は信号源 0.4 kΩ 以下なのでバッファが要る。
- ハムは 10〜600 mV 程度。**ハン窓が必須**（窓なしは 10 kHz・0.3 ms で −40 dB どまり）。初段は増幅 1 倍のバッファにし、増幅はハイパスのあと。
- 電流: 単一故障でも 10 µA 以下なら **touch は 330 kΩ ×2、plant は 1 MΩ ×2**（部品方針の 499 kΩ ×2 は 1 本短絡で 6.6 µA になり不十分だったので改める）。アースの無い充電器の PC では、接地された人が触れると別の経路で 1.6〜16 µA が流れうる。「10 µA 以下」は「本機の電源から出る分」と範囲を書く。 **追記（Akira さん 12/11 17:49 決定）: 10 µA は全電極の合計**（16 本同時接触＋単一故障でも）。上の 330 kΩ ×2 は 1 本ごとの値で、合計では足りない。exp-b で再設計中。
- plant と touch は同じ回路ブロックを定数違いで使う（plant は 0.5〜2 kHz、touch は 2〜10 kHz）。
- **近づく手は、長いワニ口線の先では 0.2〜0.5 % の変化で難しい**。proximity は、短い固定のシールド付き電極を専用に置く。「同じ電極で proximity も」は試作で最初に確かめる。
- 容量式（TSC）は、抵抗式（I/Q）に一本化できれば捨てる。設計方針 v1.1 の「まず容量式で試作」と食い違うので、exp-b では抵抗式（I/Q）を主にし、TSC は比較用に残す（Akira さんの 10 µA 決定と、Playtron が導電式に近いという調査に沿う）。
- MPE は 16 チャンネルをゾーンとして占有する。触れる 16 本のポートと混ぜず、ケーブルを分ける。設定は UMP 経由でも受ける実装が要る。

未確認のまま: MPE・BLE MIDI・UMP の規格書本文、macOS の USB MIDI 2.0 対応版、MGC3130 の在庫・納期、BGT60 の後継、Touché 原論文の詳細、超音波、機器の接触電流の規格値。
この版は点検のあとで変えたので、点検済みではない。再度、別スレッドで見る。

### 5. 進め方
1. この案を別スレッド（Fable）でチェック。
2. 未調査の先行例（Sensel、Ultraleap、MaKey MaKey、超音波）と、MGC3130 の供給状況、MIDI 2.0 の USB 記述子を調べる。
3. exp-a・exp-b に周波数掃引と 16 本の多重化を足せるか、air-kicad に伝える。
4. 設計方針と部品方針を、この案に合わせて改版する。

## English

Unified design proposal v0.2 (2026-12-11; decided to use separate devices per function), revised after a separate Fable review (facts and computed guesses are in "Review incorporated"), combining contact, non-contact and mid-air input in one device. Status: proposal. Numbers are unverified and not final until a separate Fable review. Facts (with sources), guesses and unsurveyed items are kept apart.

### Decision (Akira, 2026-12-11): separate devices per function
No single device; one device per function. The one-device plan is set aside because of interference, differing current limits, pin and CPU headroom, and one fault affecting everything (it stays below as a future option).
| Device | Role | Status |
| --- | --- | --- |
| plant | One plant (+ light). Two contacts, I/Q at 0.5–2 kHz. 3.3 µA or less (2 × 1 MΩ) | from prototype exp-a |
| touch16 | 16 touchable objects. Continuous excitation + per-electrode buffers + ADC scan, resistive I/Q primary. 10 µA or less (2 × 330 kΩ) | from prototype exp-b |
| air | Mid-air hand position. A small board using a ToF part (VL53L5CX, 8×8, 60 Hz) | parts-only, so after plant and touch16 |
| prox | Continuous values for an approaching hand (theremin-like), dedicated short shielded electrodes | after exp-a/exp-b measure proximity sensitivity |
Shared platform: the same MCU family (STM32), shared USB MIDI code (descriptors, settings persistence, CC and SysEx), the Web MIDI settings page, the KiCad part library and the analog I/Q block. On the PC each device appears as its own MIDI device (no mode switching). The order does not affect final performance, so I decided it.

### 1. Interpretation and assumptions
- Goal: use plants, touchable objects, approaching hands and mid-air motion as music input in one device. Several devices are acceptable by function, but one switchable device is preferred (Akira, 2026-12-11).
- "From scratch" means board, circuit and firmware are original; parts (chips, sensor modules) may be used. Finished products are never bought, only used as benchmarks.
- Current through the contact path: 10 µA or less through bare skin for touch16, 3.3 µA or less for plant (decided).

### 2. Prior art (what was surveyed)
See the table in the Japanese section; the sources are linked there. Findings from the review are in the Japanese table (Touché is split from the NIME 2014 example; BGT60 is discontinued; MGC3130 range is 0–10 cm; VL53L5CX field of view is 65° diagonal; Makey Makey, Ultraleap, Sensel added). Ultrasonic is not yet surveyed.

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

### Review incorporated (v0.1)
Facts (Fable review; sources in the review file in the shared folder):
1. Touché proper is CHI 2012 (LC resonance, MHz band); NIME 2014 is a separate example. Our "1–100 kHz through a high resistor" differs in circuit and band, so "same family as Touché" is withdrawn.
2. BGT60TR13C is discontinued with a 0.2 m minimum range. MGC3130 covers 0–10 cm with a 44–115 kHz carrier (overlapping our excitation band). VL53L5CX is 65° diagonal. Time-of-flight (VL53L5CX) is the first choice for mid-air.
3. On the F072 the DAC output PA4 shares a pin with an ADC input, so reading 16 inputs directly and DAC excitation cannot both be done; an external multiplexer or buffers are required.
4. USB MIDI 2.0 requires dual support: alternate setting 0 = MIDI 1.0 (bcdMSC 0x0100), alternate setting 1 = 2.0 (0x0200) (§3.1.1). TinyUSB master has a driver built that way (release version and F072 operation unconfirmed). Linux defaults to alternate setting 1. Web MIDI has no UMP, so the settings page runs on alternate setting 0.
5. USB MIDI 1.0 allows up to 16 virtual cables.

Computed guesses (to confirm on prototypes) and the design decisions that follow:
- A high resistor plus lead capacitance is a first-order RC, so sweeping adds no information. **1–3 frequencies with I/Q suffice.** With the resistors needed for 10 µA the cutoff is 0.8–4.8 kHz, so 1–10 kHz is usable (not 100 kHz). Sweeping stays as an investigation tool (the raw-data channel).
- For touch: **excite all electrodes continuously, one buffer per electrode, and scan the ADC** (one-at-a-time switching cannot do 16 × 100 Hz). Carrier 2–10 kHz, integration 10 ms. The ADC input needs a source of 0.4 kΩ or less, hence the buffers.
- Hum is about 10–600 mV; **a Hann window is required** (no window gives only −40 dB at 10 kHz and 0.3 ms). The first stage is a unity buffer; gain comes after a high-pass.
- Current: for 10 µA or less even with a single fault, **touch uses 330 kΩ × 2 and plant 1 MΩ × 2** (the parts policy's 499 kΩ × 2 gives 6.6 µA with one resistor shorted, so it is corrected). With a PC on an ungrounded charger, a grounded person touching an electrode can pass 1.6–16 µA by another path, so "10 µA or less" is scoped to "from the device's own supply". **Addendum (Akira, 2026-12-11 17:49): the 10 µA is the TOTAL over all electrodes** (16 touched at once, plus a single fault). The 330 kΩ × 2 above is per electrode and is not enough in total; exp-b is being redesigned.
- plant and touch use the same circuit block with different constants (plant 0.5–2 kHz, touch 2–10 kHz).
- **A hand approaching a long alligator lead changes the signal by only 0.2–0.5 %**, which is hard. Proximity gets dedicated short, shielded electrodes; "proximity on the same electrodes" is the first thing to test.
- Capacitive TSC is dropped if resistive I/Q can replace it. This conflicts with design policy v1.1 ("capacitive first"), so exp-b makes resistive I/Q primary and keeps TSC for comparison (in line with Akira's 10 µA decision and the finding that Playtron is conduction-based).
- MPE occupies all 16 channels as a zone; keep it off the touch-16 port by using separate cables. Settings must also be accepted over UMP.

Still unverified: MPE, BLE MIDI and UMP specification texts, macOS USB MIDI 2.0 support version, MGC3130 stock and lead time, a BGT60 successor, details of the original Touché paper, ultrasonic, the standard's touch-current limit.
This version changed after the review, so it is not reviewed; it goes to another separate check.

### 5. Next
1. Separate Fable review of this proposal.
2. Survey the unsurveyed prior art, MGC3130 availability and the MIDI 2.0 USB descriptors.
3. Tell air-kicad whether exp-a and exp-b can add a frequency sweep and 16-way multiplexing.
4. Revise the design and parts policies to match.
