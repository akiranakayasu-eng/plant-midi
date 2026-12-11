# air: 空中操作デバイス 設計 v0 / air (mid-air) device design v0

[日本語](#日本語) | [English](#english)

## 日本語

状態: 設計案 v0。実機・データシート照合は未了。別スレッドの照合を受けてから基板（exp-c）に進む。

### 目的
手や体を空中で動かして、MIDI を出す。手に触れず、電流も体に流さない（光の測距のみ）。

### センサーの比較（調べた範囲。出典の確認状況つき）
| 候補 | 方式 | 範囲・分解能 | 判断 |
|---|---|---|---|
| **VL53L5CX**（ST） | 光の飛行時間 8×8 ゾーン | 最大 400 cm、最大 60 Hz、視野 対角 65°（[ST 製品ページ](https://www.st.com/en/imaging-and-photonics-solutions/vl53l5cx.html)の検索要約。ST のページ本文は 503 で直接は読めず、データシート PDF は未確認） | 第一候補 |
| VL53L8CX（ST） | 同上の後継 | 日中の最大距離が 170 → 285 cm、低消費電力時 4.5 → 1.6 mW（[ST のコミュニティ記事](https://community.st.com/t5/developer-news/next-generation-multizone-time-of-flight-sensor-boosts-ranging/ba-p/690979)の検索要約）。API は VL53L5CX とほぼ同じ（Pololu の説明） | 入手性で選ぶ。第一候補と同格 |
| MGC3130（Microchip） | 電界（GestIC） | 0〜10 cm（販売店の説明）。搬送波 44〜115 kHz は plant・touch16 の励起帯と重なる | 載せない（空中の広い範囲に向かない） |
| BGT60TR13C（Infineon） | 60 GHz レーダー | 製造終了（以前の調査）、最小 0.2 m | 載せない |
| 超音波（HC-SR04 型） | 音波 | 未調査 | 比較として将来調べる（未確認） |

在庫と 1 年の入手性は未確認（購入先が bom-sourcing の段階）。

### MIDI への割り付け（案。USB MIDI 1.0）
- 仮想ケーブル 0（演奏用）: ノート、CC、ピッチベンド。
  - 最も近いゾーンの距離 → CC（既定 CC 16）と、距離でノートを鳴らす閾値モード（既定オフ）。
  - 重心の左右・上下 → CC 17・18。
  - 体積（近いゾーンの数）→ CC 19。
  - 手が視野に無いときは CC を 0 にし、無効状態を設定ページで選べるようにする（保持／0）。
- 64 ゾーンの生データは MIDI に載せない（CC 64 個は混雑する）。調査用に CDC か SysEx で別に出す。
- 設定は SysEx（設定ページ＝Web MIDI から）。plant・touch16 と同じ設定の流儀にそろえる。

### ファームの処理（`core/` に追加予定、ハードに依存しない部分）
- 8×8 の距離・状態配列 → 最近点、重心、近接ゾーン数、ノイズ除去（中央値＋指数平滑）を計算する関数。ST の API（ULD）は MIT/ST のライセンスを確認してから使う（未確認）。

### 試作 exp-c（依頼書は別途）
STM32F072（plant・touch16 と共通）＋ VL53L5CX（または L8CX）＋ I2C。電源は 3.3 V から LDO（AVDD・IOVDD の電圧はデータシートで確認）。光を遮らない窓のカバー設計。LPn・RST・INT のピンを MCU に出す。

### 未確認・要確認
データシートの値（電圧、I2C 速度、ファームの書き込み容量 約 90 KB の RAM／フラッシュ要求。F072 は 128 KB フラッシュ・16 KB RAM で足りない可能性がある）。**ここは重要**: VL53L5CX のファームは起動時に約 84 KB をセンサーに転送する必要があり、F072 のフラッシュに収まらない恐れがある（未確認）。MCU を F072 から F4 か G4 級に上げる必要が出るかもしれない。

## English

Status: design v0. Not hardware-tested, not datasheet-checked. A separate-thread check comes before the board (exp-c).

### Purpose
Produce MIDI from hand/body motion in the air, without touching and without any current through the body (optical ranging only).

### Sensor comparison (what could be found; verification noted)
| Candidate | Method | Range / resolution | Verdict |
|---|---|---|---|
| **VL53L5CX** (ST) | Optical time-of-flight, 8×8 zones | up to 400 cm, up to 60 Hz, 65° diagonal FoV ([ST product page](https://www.st.com/en/imaging-and-photonics-solutions/vl53l5cx.html), from a search summary; the page itself returned 503 and the datasheet PDF was not read) | First choice |
| VL53L8CX (ST) | Successor | daylight range 170 → 285 cm, low-power 4.5 → 1.6 mW ([ST community article](https://community.st.com/t5/developer-news/next-generation-multizone-time-of-flight-sensor-boosts-ranging/ba-p/690979), search summary); API nearly identical (Pololu) | Equal; choose by availability |
| MGC3130 (Microchip) | Electric field (GestIC) | 0–10 cm (distributor); carrier 44–115 kHz overlaps our excitation band | Not used (range too short) |
| BGT60TR13C (Infineon) | 60 GHz radar | discontinued (earlier survey), min 0.2 m | Not used |
| Ultrasonic (HC-SR04 type) | Sound | not surveyed | Survey later (unverified) |

Stock and 1-year availability are unchecked (the bom-sourcing stage).

### MIDI mapping (proposal; USB MIDI 1.0)
- Virtual cable 0 (performance): notes, CC, pitch bend. Nearest-zone distance → CC 16 (optional distance-threshold note mode, off by default); centroid X/Y → CC 17/18; volume (count of near zones) → CC 19. With no hand in view CCs go to 0 (hold/zero selectable on the settings page).
- The raw 64 zones are not sent as MIDI (64 CCs would flood the bus); a CDC or SysEx channel carries them for investigation.
- Settings via SysEx (Web MIDI settings page), same style as plant and touch16.

### Firmware (hardware-independent part to add under `core/`)
8×8 distance/status arrays → nearest point, centroid, near-zone count, noise reduction (median + exponential smoothing). ST's ULD driver licence must be checked before use (unverified).

### Prototype exp-c (request written separately)
STM32F072 (shared with plant/touch16) + VL53L5CX (or L8CX) + I2C; LDO from 3.3 V (AVDD/IOVDD per datasheet); window cover that does not block the light; LPn, RST, INT routed to the MCU.

### Unverified / to check
Datasheet values (voltages, I2C speed). **Important:** the VL53L5CX firmware is uploaded to the sensor at start-up, roughly 84 KB (unverified), which may not fit the F072's 128 KB flash / 16 KB RAM. The MCU may need to move up to an F4/G4-class part.
