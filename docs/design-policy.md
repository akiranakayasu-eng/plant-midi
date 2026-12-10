[日本語](#日本語) | [English](#english)

## 日本語

設計方針 v1（2026-12-10）。状態: 方針案。回路・部品は未検証の推測を含み、データシートでの照合（別スレッドのチェック）を通るまで確定しない。

### 1. 作るもの
同じ土台の 2 機種。どちらも USB MIDI クラス準拠、基板・ファームはフルスクラッチ（部品は買ってよい）。名前は仮称で、他社の商標を使わない。
- **plant**（植物 1 本＋光）: 2 つの接点を植物につなぎ、強さをノートと CC90 にする。仕様は `docs/midi-spec.md`。
- **touch16**（触れる物 16 本）: 16 本のクリップ先の物に触れると、ピンごとのノートが鳴る。素肌で触れるアース接点を持つ。仕様は未作成（`docs/touch16-spec.md` を作る）。

### 2. 共通の土台
- MCU 候補: STM32F072（USB フルスピード、水晶なしで動作、タッチ検出 TSC、12 ビット ADC・DAC を内蔵）。**未検証**。代替は STM32G0B1、STM32L0x2。データシートで USB・TSC のピン数と群の構成を確かめてから決める。
- 共通ブロック: USB-C、ESD 保護、3.3 V LDO、SWD、ブートローダーは MCU 内蔵の USB DFU（自作しない）。
- 基板は 2 枚（plant、touch16）。回路ブロックは共通にして KiCad の部品ライブラリを共有する。
- USB 層は MCU メーカーの USB 部品（BSD ライセンス）を部品として使い、MIDI の記述子・設定・保存は自作する。

### 3. plant の回路方針（推測を含む）
- 事実: 既製品は接点 2 つ（両方つなぐ）と周囲光センサー。出力は USB MIDI（`調査と方針案v0.md`）。
- 測り方（案）: MCU の PWM か DAC から小さな交流を作り、直列の高抵抗と DC カットのコンデンサ越しに接点 A へ。接点 B は FET 入力のオペアンプで受けて ADC へ。励起に同期して I/Q を取り（ロックイン）、振幅と位相を 50 Hz で `core/` に渡す。直流は流さない（植物と電極の劣化を避ける）。
- 光: フォトダイオードかフォトトランジスタ → ADC。
- 安全: 電極に流す電流は数 µA 以下を設計目標にする（根拠となる規格値は未確認）。USB のノイズは LC フィルターとアナログ専用の電源で分ける。
- 先に確かめること（試作基板）: 励起周波数（1 kHz〜100 kHz を掃引）、電極の材質、植物 3 種での信号の大きさ、50 Hz の電源ノイズの影響。

### 4. touch16 の回路方針（推測を含む）
- MCU の TSC で 16 チャンネルを測る。TSC は 1 群に 1 本のサンプリングコンデンサを使うため、群の構成（2 本×8 群など）をデータシートで確かめる。
- ピンごとに低容量の ESD 保護と直列抵抗。素肌のアース接点は別の入力にする。
- 既製品が抵抗と容量のどちらで測るかは非公開。まず容量式で試作し、導電物・植物・果物で確かめる。

### 5. ソフト方針
- `core/`: 標準 C、ハード非依存、PC でテスト（plant は済）。touch16 用に `core/touch_core.c` を足す（仕様が先）。
- `fw/`: MCU 依存（ADC・TSC・USB・フラッシュ保存）。CI は ARM 向けコンパイルまで。
- `sim/`: 擬似機。`web/`: Web MIDI 設定ページ（plant は済、touch16 を足す）。
- `hw/`: KiCad。air-kicad の領分。
- 実機で試していないことは「確認済み」と書かない。

### 6. 進め方
1. 方針（この文書）→ 別スレッドで Fable がチェック。
2. 部品の設計方針（部品表の候補・データシート照合）→ Fable がチェック。
3. 試作基板（plant の測り方）→ KiCad で回路設計 → Fable がチェック。
4. 並行して Codex: `sim/`（#7）、CI（#8）、touch16 の仕様書、`touch_core`、fw の骨組み。
5. 基板発注・組み立て・植物 3 種と 16 本で実機確認。

### 7. 未検証・未決
MCU の品種、TSC の構成、励起周波数と電流の上限、電極材質、商標・特許（調べていない）、価格（見ていない）。

## English

Design policy v1 (2026-12-10). Status: proposal. Circuit and part choices contain unverified guesses and are not final until checked against datasheets by a separate review thread.

### 1. What we build
Two devices on one platform. Both are class-compliant USB MIDI; board and firmware are original (parts may be bought). Names are working names; no third-party trademarks.
- **plant** (one plant plus light): two contacts on the plant; intensity becomes notes and CC90. Spec: `docs/midi-spec.md`.
- **touch16** (16 touchable objects): touching an object on a clip lead plays a per-pin note; has a bare-skin ground contact. Spec not written yet (`docs/touch16-spec.md`).

### 2. Common platform
- MCU candidate: STM32F072 (USB full speed, crystal-less, touch sensing controller TSC, 12-bit ADC and DAC). **Unverified.** Alternatives: STM32G0B1, STM32L0x2. Confirm USB, TSC channel count and group layout from datasheets first.
- Shared blocks: USB-C, ESD protection, 3.3 V LDO, SWD; bootloader is the MCU's built-in USB DFU (not self-written).
- Two boards (plant, touch16) sharing circuit blocks and one KiCad library.
- The vendor's BSD-licensed USB middleware is used as a part; MIDI descriptors, settings and persistence are original.

### 3. plant circuit policy (includes guesses)
- Fact: the reference product uses two contacts (both connected) and an ambient light sensor, outputting USB MIDI (`調査と方針案v0.md`).
- Measurement (proposal): generate a small AC signal from MCU PWM/DAC, drive contact A through a high series resistor and a DC-blocking capacitor; read contact B with a FET-input op-amp into the ADC. Lock-in detection (I/Q synchronous to the excitation) yields amplitude and phase at 50 Hz for `core/`. No DC current, to avoid damaging plant and electrode.
- Light: photodiode or phototransistor into the ADC.
- Safety: design target of a few µA or less through the electrodes (the governing standard value is unchecked). Separate analog supply and LC filtering against USB noise.
- To confirm on a prototype board: excitation frequency (sweep 1 kHz–100 kHz), electrode material, signal size on three plant species, 50 Hz mains-noise impact.

### 4. touch16 circuit policy (includes guesses)
- Measure 16 channels with the MCU's TSC. Each TSC group uses one sampling capacitor, so confirm the group layout (e.g. 2 channels × 8 groups) from the datasheet.
- Low-capacitance ESD protection and a series resistor per pin; the bare-skin ground contact is a separate input.
- Whether the reference product measures resistance or capacitance is not public. Prototype capacitive first and test on conductive objects, plants and fruit.

### 5. Software policy
- `core/`: portable C, hardware-independent, PC-tested (plant done). Add `core/touch_core.c` for touch16 (spec first).
- `fw/`: MCU-specific (ADC, TSC, USB, flash storage); CI compiles for ARM only.
- `sim/`: simulator. `web/`: Web MIDI settings page (plant done; touch16 to add).
- `hw/`: KiCad, owned by air-kicad.
- Never claim real-device checks that were not done.

### 6. Process
1. Policy (this document) → checked by a separate Fable thread.
2. Parts design policy (BOM candidates, datasheet cross-check) → Fable check.
3. Prototype board (plant measurement) → KiCad circuit design → Fable check.
4. In parallel, Codex: `sim/` (#7), CI (#8), touch16 spec, `touch_core`, firmware skeleton.
5. Order boards, assemble, test on three plant species and 16 pins.

### 7. Unverified / open
MCU part, TSC layout, excitation frequency and current limit, electrode material, trademarks and patents (not searched), prices (not checked).
