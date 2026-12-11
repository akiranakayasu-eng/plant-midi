[日本語](#日本語) | [English](#english)

## 日本語

設計方針 v1.1（2026-12-11）。別スレッドの Fable 点検（2026-12-10、データシート DS9826・DS13560・DS10689・DS10182）の指摘 5 件を反映済み。状態: 方針案。回路・部品は未検証の推測を含み、データシートでの照合（別スレッドのチェック）を通るまで確定しない。

### 1. 作るもの
同じ土台の 2 機種。どちらも USB MIDI クラス準拠、基板・ファームはフルスクラッチ（部品は買ってよい）。名前は仮称で、他社の商標を使わない。
- **plant**（植物 1 本＋光）: 2 つの接点を植物につなぎ、強さをノートと CC90 にする。仕様は `docs/midi-spec.md`。
- **touch16**（触れる物 16 本）: 16 本のクリップ先の物に触れると、ピンごとのノートが鳴る。素肌で触れるアース接点を持つ。仕様は未作成（`docs/touch16-spec.md` を作る）。

### 2. 共通の土台
- MCU: **STM32F072 の 100 ピン（V 型）**を第一候補にする（USB フルスピード、水晶なし、TSC、12 ビット ADC・DAC。DS9826 3.13・3.21 節）。TSC は 1 群 4 本のうち 1 本がコンデンサで最大 3 本がチャンネル。USB の D−/D+（PA11/PA12）は第 4 群と同じピンなので、USB 使用時の TSC は 24−2 = 22 本。64 ピンは 16 本ちょうどで余りゼロ、48 ピンは 15 本で不足（Table 5・6）。
- 外れた候補: STM32G0B1（TSC なし、DS13560）、L052（内蔵ブートローダーが USB DFU 非対応、DS10182）。L072 は USB DFU に対応（DS10689）、TSC 群数は多いが 64 ピンのピン表との突き合わせが未実施なので、第二候補として保留。
- 共通ブロック: USB-C、ESD 保護、3.3 V LDO、SWD、ブートローダーは MCU 内蔵の USB DFU（自作しない）。
- 基板は 2 枚（plant、touch16）。回路ブロックは共通にして KiCad の部品ライブラリを共有する。
- USB 層は TinyUSB（MIT ライセンス）を部品として使い、MIDI の記述子・設定・保存は自作する。ST の USB ミドルウェアは SLA0044（ST 製 MCU 限定の条件つき）で BSD ではないため使わない。TinyUSB の F072 対応とライセンスは採用前に確認する。

### 3. plant の回路方針（推測を含む）
- 事実: 既製品は接点 2 つ（両方つなぐ）と周囲光センサー。出力は USB MIDI（`調査と方針案v0.md`）。
- 測り方（案）: MCU の PWM か DAC から小さな交流を作り、直列の高抵抗と DC カットのコンデンサ越しに接点 A へ。接点 B は FET 入力のオペアンプで受けて ADC へ。励起に同期して I/Q を取り（ロックイン）、振幅と位相を 50 Hz で `core/` に渡す。直流は流さない（植物と電極の劣化を避ける）。
- 光: フォトダイオードかフォトトランジスタ → ADC。
- 安全: 電極に流す電流は数 µA 以下を設計目標にする（根拠となる規格値は未確認）。USB のノイズは LC フィルターとアナログ専用の電源で分ける。
- 励起は PWM の矩形波でなく DAC の正弦波にする（奇数次高調波を避ける）。積分は 100 ms 以上にして 50 Hz と 60 Hz のハムを同時に落とす。ハムは増幅の前に落とす（初段の飽和を避ける）。接点 B 側のオペアンプの直流バイアスは、中点電圧（VREF/2）を高抵抗で与える案から試す。
- 電流の上限は部品で保証する（3.3 V に直列 1 MΩ で最大 3.3 µA、単一故障でも超えない）。参考値: 医用の IEC 60601-1 第 3 版の患者漏れ電流は CF 形 10 µA、B・BF 形 100 µA（二次資料。規格本文は未確認）。
- `core/` は現在 1 つの値しか受けない。位相を使うなら API の追加が要る（試作で位相が有用と分かってから）。
- 先に確かめること（試作基板）: 励起周波数（1 kHz〜100 kHz を掃引。長い線の容量が高い周波数で支配するので線込みで評価）、電極の材質、植物 3 種での信号の大きさ。

### 4. touch16 の回路方針（推測を含む）
- 容量式（MCU の TSC）と抵抗式（体を通る微小電流を見る）の両方を試作して比べる。データシートは TSC を「誘電体で覆ったセンサー」向けと説明しており（DS9826 3.13 節）、素肌が長い線の先の物に直接触れる使い方は想定外。線の容量と静電気放電の影響が大きいはずで、既製品に素肌用アースがあることは抵抗式を示唆する（推測）。
- TSC は 1 群 4 本のうち 1 本がコンデンサで、最大 3 本がチャンネル。F072 の 100 ピンで 22 本使えるので、16 本のほかに予備・アースの入力を置ける。
- ピンごとに低容量の ESD 保護と直列抵抗。素肌のアース接点は別の入力にする。
- **電流の上限（2026-12-11 Akira さん決定）**: touch16 の素肌に流れる電流は 10 µA 以下（単一故障でも）。**2026-12-11 17:49 追記（Akira さん決定）: 10 µA は触れた全電極の合計。16 本すべてに同時に触れ、体が GND につながっていても、単一故障を含め合計 10 µA 以下。** 1 本ごとに 330 kΩ ×2 では 16 本同時で約 32 µA になるため、励起振幅か直列抵抗を見直す（exp-b で設計し直し中）。 **単一故障の範囲（Akira さん決定 12/11 20:57）: 抵抗の短絡に加え、抵抗が外れる（開放）故障まで守る。試作では、オペアンプ U4 の出力が電源側に張り付く故障は対象外。**plant は 3.3 µA 以下のまま。3.3 V ÷ 10 µA = 330 kΩ 以上の直列抵抗が要るため、容量式の TSC は、電極側の直列抵抗を増やしても感度が保てるか試作で測ってから採用する。測れなければ抵抗式（微小電流）を主にする。根拠: 医用 IEC 60601-1 の直流の患者補助電流 10 µA（二次資料。規格本文は未確認）。感じ始めは約 0.5 mA（IEC 60479-1 の解説）。Playtronica 公式は数値を公開していない（安全ページ）。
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
L072 64 ピンの TSC 本数、TinyUSB の F072 対応、容量式と抵抗式のどちらが touch16 に合うか、励起周波数、電極材質、商標・特許（調べていない）、価格（見ていない）。

## English

Design policy v1.1 (2026-12-11). Incorporates the five findings of the separate Fable review of 2026-12-10 (datasheets DS9826, DS13560, DS10689, DS10182). Status: proposal. Circuit and part choices contain unverified guesses and are not final until checked against datasheets by a separate review thread.

### 1. What we build
Two devices on one platform. Both are class-compliant USB MIDI; board and firmware are original (parts may be bought). Names are working names; no third-party trademarks.
- **plant** (one plant plus light): two contacts on the plant; intensity becomes notes and CC90. Spec: `docs/midi-spec.md`.
- **touch16** (16 touchable objects): touching an object on a clip lead plays a per-pin note; has a bare-skin ground contact. Spec not written yet (`docs/touch16-spec.md`).

### 2. Common platform
- MCU: **STM32F072, 100-pin (V) package** is the first choice (USB full speed, crystal-less, TSC, 12-bit ADC and DAC; DS9826 §3.13, §3.21). A TSC group has 4 pins: one is the sampling capacitor and up to 3 are channels. USB D−/D+ (PA11/PA12) share pins with TSC group 4, so with USB the TSC offers 24−2 = 22 channels. The 64-pin package gives exactly 16 with nothing spare; the 48-pin gives 15 (Tables 5 and 6).
- Ruled out: STM32G0B1 (no TSC, DS13560) and L052 (built-in bootloader has no USB DFU, DS10182). L072 supports USB DFU (DS10689) and has more TSC groups, but its 64-pin pinout has not been cross-checked; kept as second choice.
- Shared blocks: USB-C, ESD protection, 3.3 V LDO, SWD; bootloader is the MCU's built-in USB DFU (not self-written).
- Two boards (plant, touch16) sharing circuit blocks and one KiCad library.
- The USB layer uses TinyUSB (MIT) as a part; MIDI descriptors, settings and persistence are original. ST's USB middleware is under SLA0044 (conditional, ST MCUs only), not BSD, so it is not used. TinyUSB's F072 support and license are to be confirmed before adoption.

### 3. plant circuit policy (includes guesses)
- Fact: the reference product uses two contacts (both connected) and an ambient light sensor, outputting USB MIDI (`調査と方針案v0.md`).
- Measurement (proposal): generate a small AC signal from MCU PWM/DAC, drive contact A through a high series resistor and a DC-blocking capacitor; read contact B with a FET-input op-amp into the ADC. Lock-in detection (I/Q synchronous to the excitation) yields amplitude and phase at 50 Hz for `core/`. No DC current, to avoid damaging plant and electrode.
- Light: photodiode or phototransistor into the ADC.
- Safety: design target of a few µA or less through the electrodes (the governing standard value is unchecked). Separate analog supply and LC filtering against USB noise.
- Excite with a DAC sine rather than a PWM square wave (avoids odd harmonics). Integrate over 100 ms or more so 50 Hz and 60 Hz hum are both rejected; remove hum before amplification so the first stage does not saturate. For the DC bias of the op-amp on contact B, start with a mid-rail (VREF/2) through a high resistor.
- The current limit is guaranteed by parts: 1 MΩ in series at 3.3 V gives at most 3.3 µA, even with a single fault. Reference: IEC 60601-1 3rd ed. patient leakage is 10 µA for type CF and 100 µA for B/BF (secondary sources; the standard itself was not read).
- `core/` currently accepts one value per sample; using phase needs an API addition (after a prototype shows phase is useful).
- To confirm on a prototype board: excitation frequency (sweep 1 kHz–100 kHz; long leads add capacitance at high frequency, so evaluate with the leads), electrode material, signal size on three plant species.

### 4. touch16 circuit policy (includes guesses)
- Prototype both capacitive (MCU TSC) and resistive (a tiny current through the body) sensing and compare. The datasheet describes the TSC for sensors covered by a dielectric (DS9826 §3.13); bare skin touching an object on a long lead is outside that. Lead capacitance and ESD will matter, and the skin ground contact on the reference product hints at resistive sensing (guess).
- A TSC group has 4 pins, one being the capacitor and up to 3 channels. The 100-pin F072 gives 22 usable channels, leaving spares beyond the 16 plus ground input.
- Low-capacitance ESD protection and a series resistor per pin; the bare-skin ground contact is a separate input.
- **Current limit (decided by Akira, 2026-12-11)**: current through bare skin on touch16 is 10 µA or less, even with a single fault. **Addendum 2026-12-11 17:49 (Akira): the 10 µA is the TOTAL over all touched electrodes** — with all 16 touched at once by a grounded body, still 10 µA or less in total including a single fault. Per-electrode 2 × 330 kΩ would give about 32 µA with 16 touched, so excitation amplitude or series resistance is being redesigned in exp-b. **Scope of single faults (Akira, 2026-12-11 20:57): besides a shorted resistor, an open (detached) resistor is also covered. For the prototype, an op-amp (U4) output stuck at a rail is out of scope.** plant stays at 3.3 µA or less. 3.3 V ÷ 10 µA needs 330 kΩ or more in series, so capacitive TSC is adopted only if the prototype shows sensitivity survives that resistance; otherwise resistive (micro-current) sensing is primary. Basis: IEC 60601-1 DC patient auxiliary current of 10 µA (secondary source; the standard itself not read). Perception starts near 0.5 mA (IEC 60479-1 summary). Playtronica publishes no figure (its safety page).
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
L072 64-pin TSC count, TinyUSB support on F072, whether capacitive or resistive suits touch16, excitation frequency, electrode material, trademarks and patents (not searched), prices (not checked).
