# air: 空中操作デバイス 設計 v0.1 / air (mid-air) device design v0.1

[日本語](#日本語) | [English](#english)

## 日本語

状態: 設計案 v0.1（別スレッドの点検 [air_prox設計v0の点検_2026-12-11.md](https://github.com/akiranakayasu-eng/claude-shared-docs/blob/main/projects/tool-develop/plant-instrument/air_prox%E8%A8%AD%E8%A8%88v0%E3%81%AE%E7%82%B9%E6%A4%9C_2026-12-11.md)（claude-shared-docs は非公開）を反映）。**v0.1 の変更はまだ点検していない。** 実機・ビルド大きさは未測定。点検が通るまで基板（exp-c）に進まない。

### 目的
手や体を空中で動かして MIDI を出す。触れず、体に電流も流さない（光の測距のみ）。

### センサー
| 候補 | 内容 | 判断 |
|---|---|---|
| **VL53L5CX**（ST） | 光の飛行時間 8×8 または 4×4 ゾーン。**4×4 で 60 Hz、8×8 は 15 Hz まで**。検出範囲は水平 45°・垂直 45°（対角 65°）。最短 2 cm。電源は AVDD・IOVDD とも 3.3 V の 1 本で足りる。I2C 400 kHz〜1 MHz。Class 1 レーザー（940 nm）。ULD は BSD 3 条項を選べる | **第一候補** |
| VL53L8CX（ST） | 後継。AVDD 3.3 V＋CORE 1.8 V＋IOVDD 1.2/1.8 V の 3 系統が要り、3.3 V の MCU にはレベル変換が必要。日中の距離に強く、供給が長い（検索要約: 2030 年 12 月まで、L5CX は 2028 年 7 月まで） | 回路が簡単な L5CX を先に。必要なら L8CX |
| MGC3130 | 0〜10 cm。搬送波が励起帯と重なる | 載せない |
| BGT60TR13C | 製造終了 | 載せない |
| 超音波 | 未調査 | 将来の比較 |

出典はすべて点検文書に記載。ST と販売店のページは直接読めず、検索要約のものがある（点検文書に明記）。

### 性能の目安（データシート値。実機未測定）
- 「最大 400 cm」は暗所・全面を覆う白い的のとき。5 klx・灰色 17 % の的では 8×8・15 Hz で内側 約 80 cm。手は視野を覆わないのでさらに短い。目標は **2〜60 cm 程度（室内）**。舞台照明（ハロゲンは 940 nm を多く含む）の下の実測を exp-c の確認項目にする。
- 既定は **4×4・60 Hz**（1 コマ約 17 ms）。8×8・15 Hz（約 67 ms）は演奏には遅い（推測）。処理は 16 ゾーンでも成り立つように書く。
- 距離 30 cm で一辺約 25 cm の範囲（4×4 の 1 ゾーン約 6 cm、8×8 は約 3 cm、計算）。
- 起動時にファーム（約 84 KB）を I2C で送るので、起動に 1〜2 秒かかる。

### 電源
USB 5 V から 3.3 V の LDO。センサー分として **150 mA 以上の余裕**（連続測距 3.3 V で 313 mW、ピークは各電源 +10 mA）。SDA・SCL は 2.2 kΩ のプルアップ、INT・LPn・RSVD6 は 47 kΩ で +3V3 へプルアップ、**I2C_RST は 47 kΩ で GND へプルダウン**（High でリセットのため。前の版の「プルアップ」は誤りで、別スレッドの照合で回路図が正しいと確認）。サーマルパッドは GND。IOVDD は AVDD と同時か後に立ち上げる。

### MCU とファームの大きさ
- ファーム 86,016 バイト＋定数で合計 87,803 バイト。STM32F072 の 128 KB 品（VB）に収まる見込みと点検で言われたが、**CI の実測（下記）では余裕がほとんど無く、収まらない公算が大きい**。64 KB 品は不可。残り約 43 KB に ULD のコード・TinyUSB・core・設定を入れる。**コード量は未実測**なので、基板の前に ULD＋TinyUSB＋core を F072 向けにビルドし `arm-none-eabi-size` で測る。足りなければ、TSC を使わない air だけ STM32G0B1（フラッシュが大きい）を検討する（推測、要確認）。
- **サイズの測定（CI、2026-12-11、`.github/workflows/fw-size.yml`）**: plant・touch16・I/Q・USB MIDI の core を F072（Cortex-M0、`-Os`）でリンクすると text 22,728 B（double と libm の soft-float を含む）。TinyUSB（MIDI＋CDC）は約 11.9 KB（usbd_control は別ファイル名でビルドされず未算入のため、さらに 1〜2 KB 増える見込み）。合計 約 37 KB。ULD の定数 87,803 B と足すと約 125 KB で、**128 KB（131,072 B）の残りが約 6 KB しかなく、ULD のコード（未測定。1 万バイト台の見込み）を入れると収まらない公算が大きい**。対策の候補: core の double を float・整数にして小さくする（22.7 KB は大半が soft-float）、CDC を外す、MCU を G0B1 や F4 に上げる。ULD のコードを測るまで MCU は確定しない（ULD の公式 C ソースは ST の配布物で、CI からは未取得）。
- RAM は約 5.4 KB（16 KB の約 1/3）。ファームは RAM に写さずフラッシュから I2C へ直接送れる。
- plant・touch16 とは**別のバイナリ**にする。生データ用に CDC を足すと MIDI＋CDC の複合デバイスになり、その大きさも測る。

### MIDI への割り付けと設定
- 仮想ケーブル 0: ノート、CC、ピッチベンド。最も近いゾーンの距離 → CC 16（距離の閾値でノートを鳴らすモードは既定オフ）、重心の左右・上下 → CC 17・18、近いゾーンの数 → CC 19。手が無いときは CC を 0 にするか保持するかを設定で選ぶ。
- 64 ゾーンの生データは MIDI に載せない。調査用に CDC（または別の出力）で出す。
- **設定は plant・touch16 と同じく ch1 の独自 CC（102〜）で行う（SysEx は使わない）**。割り付けは air の仕様書（作成予定）で決め、plant・touch16 と重ならないようにする。

### 試作 exp-c
**STM32L433CCT6（256 KB、LQFP48、USB FS は水晶なし、I2C は 1 MHz 対応。CI の実測で F072 128 KB は収まらない公算のため変更。G0B1CET6 は在庫が LCSC の 38 個だけで「2 社以上」を満たさず見送り。L433CC は Farnell 1,450・LCSC 1,329・Mouser 569、2026-12-11 のページの値、ST の長期供給は 2036 年 1 月まで。USB は DS11449 Rev 8 の表紙と機能表で確認）**＋VL53L5CX＋センサー電源のロードスイッチ（TPS22917、MCU で入り切り。立ち上がりは計算で約 200 µs、条件は 275 µs 以内で余裕が小さいので実機で波形を見る）、窓は 12×8 mm の穴（計算。ガラスは置かない）、窓のカバー（クロストーク校正の手順が要る）。LPn・INT・I2C_RST を MCU に出す。**exp-c の前に、評価用小基板 VL53L5CX-SATEL で距離・速さ・照明の影響を測るのを勧める**（光学 LGA16 で手はんだはできない）。

### 入手性（検索要約、2026-12-11）
MCU は STM32L433CCT6（3 社に在庫。上記）。センサー電源の入り切りは PB2（PA15 はリセット中に内蔵プルアップが効き勝手に電源が入るため避けた）。電源を切っている間は LPn・I2C_RST を Low か入力にする。BOOT0 は専用ピンで、JP3 が出荷時に効くかはリファレンスマニュアルが読めず未確認（確かめ方は組み立て手順に）。
VL53L5CXV0GC/1 は DigiKey で Active、在庫約 3,300〜8,500 個、納期 22 週。SATEL 基板は DigiKey Japan と RS Japan にあり。1 年は買える見込み。秋月・スイッチサイエンス・Mouser・LCSC は未確認。

## English

Status: design v0.1, reflecting the separate-thread review (air_prox design v0 review, in the private claude-shared-docs repo). **The v0.1 changes are not yet reviewed.** No hardware or build-size measurement yet. No board (exp-c) until the review passes.

### Purpose
MIDI from hand/body motion in the air, without touch and without current through the body (optical ranging only).

### Sensors
| Candidate | Content | Verdict |
|---|---|---|
| **VL53L5CX** (ST) | Optical ToF, 8×8 or 4×4 zones. **60 Hz at 4×4, only 15 Hz at 8×8.** Field 45° horizontal × 45° vertical (65° diagonal). Minimum 2 cm. One 3.3 V rail suffices for AVDD and IOVDD. I2C 400 kHz–1 MHz. Class 1 laser (940 nm). ULD may be used under BSD 3-clause | **First choice** |
| VL53L8CX (ST) | Successor. Needs AVDD 3.3 V + CORE 1.8 V + IOVDD 1.2/1.8 V and level shifting to a 3.3 V MCU. Better in daylight, longer supply (search summary: Dec 2030 vs Jul 2028 for L5CX) | L5CX first (simpler); L8CX if needed |
| MGC3130 | 0–10 cm; carrier overlaps our excitation band | Not used |
| BGT60TR13C | Discontinued | Not used |
| Ultrasonic | Not surveyed | Later comparison |

All sources are in the review document; some ST/distributor pages were not directly readable (noted there).

### Performance (datasheet values; not measured)
- "400 cm max" is for a dark scene and a white target filling the view. At 5 klx with a 17 % grey target, 8×8 at 15 Hz reaches about 80 cm; a hand fills less of the view, so shorter. Target **2–60 cm indoors**; measuring under stage lighting (halogen emits much 940 nm) is an exp-c check item.
- Default **4×4 at 60 Hz** (~17 ms per frame); 8×8 at 15 Hz (~67 ms) is slow for performance (guess). Processing works for 16 zones.
- At 30 cm the view is about 25 cm wide (≈6 cm per 4×4 zone, ≈3 cm per 8×8 zone; calculated).
- The ~84 KB firmware is sent over I2C at start-up, so boot takes 1–2 s.

### Power
3.3 V LDO from USB 5 V with **≥150 mA headroom** for the sensor (313 mW continuous at 3.3 V; peaks +10 mA per rail). Pull-ups: 2.2 kΩ on SDA/SCL; 47 kΩ pull-ups to +3V3 on INT/LPn/RSVD6; **I2C_RST gets a 47 kΩ pull-DOWN to GND** (reset is active high; the earlier "pull-up" was wrong, confirmed by the separate review, the schematic is right); thermal pad to GND; IOVDD up with or after AVDD.

### MCU and firmware size
- Firmware 86,016 bytes, constants total 87,803 bytes: the review said it fits the 128 KB STM32F072 (VB), but **the CI measurement (below) leaves almost no margin and it probably does not fit**; the 64 KB part does not. About 43 KB remain for ULD code, TinyUSB, core and settings. **Code size is unmeasured**: before the board, build ULD + TinyUSB + core for F072 and measure with `arm-none-eabi-size`. If short, consider STM32G0B1 (more flash; air does not use TSC) (guess, to confirm).
- **Size measurement (CI, 2026-12-11, `.github/workflows/fw-size.yml`)**: the plant/touch16/I-Q/USB-MIDI core linked for F072 (Cortex-M0, `-Os`) is 22,728 B of text (including soft-float double and libm). TinyUSB (MIDI+CDC) is about 11.9 KB (usbd_control was not built under its old filename and is uncounted, so add 1–2 KB). Total about 37 KB. With the 87,803 B of ULD constants that is about 125 KB, **leaving about 6 KB of the 128 KB (131,072 B) — and the ULD code (unmeasured, likely ~10 KB) probably does not fit.** Options: shrink core by replacing double with float/integers (most of the 22.7 KB is soft-float), drop CDC, or move the MCU to G0B1 or an F4. The MCU stays open until the ULD code is measured (ST's official C source is a vendor download; CI did not fetch it).
- RAM about 5.4 KB (1/3 of 16 KB); firmware can stream from flash to I2C without a RAM copy.
- Build a **separate binary** from plant/touch16; adding CDC for raw data makes a MIDI+CDC composite device whose size must also be measured.

### MIDI mapping and settings
- Virtual cable 0: notes, CC, pitch bend. Nearest-zone distance → CC 16 (distance-threshold note mode off by default); centroid X/Y → CC 17/18; near-zone count → CC 19; no hand → zero or hold (setting).
- The 64-zone raw data is not MIDI; send it over CDC (or another channel) for investigation.
- **Settings use ch1 custom CCs (102 onward) like plant and touch16 — no SysEx.** The air spec (to be written) assigns numbers that do not collide with the others.

### Prototype exp-c
**STM32L433CCT6 (256 KB, LQFP48, crystal-less USB FS, I2C at 1 MHz; changed because the CI measurement says F072 128 KB probably does not fit. G0B1CET6 was dropped: only 38 in stock at LCSC, failing the two-supplier rule. L433CC: Farnell 1,450, LCSC 1,329, Mouser 569 on 2026-12-11; ST longevity to Jan 2036; USB confirmed on the DS11449 Rev 8 cover and feature table)** + VL53L5CX + a load switch for the sensor supply (TPS22917, MCU-controlled; rise time ≈200 µs by calculation against a 275 µs limit, so little margin: view the waveform on hardware), window as a 12×8 mm opening (calculated; no glass), window cover (crosstalk calibration procedure needed); route LPn, INT, I2C_RST to the MCU. **Before exp-c, measure range/speed/lighting with the VL53L5CX-SATEL evaluation board** (optical LGA16, not hand-solderable).

### Availability (search summary, 2026-12-11)
MCU is STM32L433CCT6 (in stock at three suppliers, above). The sensor supply switch is on PB2 (PA15 has an internal pull-up during reset that would power the sensor). While the supply is off, hold LPn and I2C_RST low or as inputs. BOOT0 is a dedicated pin; whether JP3 works from the factory state is unconfirmed (the reference manual could not be read; the check is in the assembly notes).
VL53L5CXV0GC/1: Active at DigiKey, about 3,300–8,500 in stock, 22-week lead time. SATEL board at DigiKey Japan and RS Japan. Likely buyable for a year. Akizuki, Switch Science, Mouser, LCSC unchecked.
