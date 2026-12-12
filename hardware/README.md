[日本語](#日本語) | [English](#english)

## 日本語

plant-midi の試作基板 3 枚の KiCad データです。KiCad 10.0.7 で作りました。

**状態: 回路図と基板は別の担当による照合済み。未発注。実機はまだ無く、動作は確かめていません。**

| フォルダ | 目的 | 基板 | 主な部品 |
|---|---|---|---|
| [`exp_a/`](exp_a/) | plant: 植物の接点 2 つと光を測る試作 | 92 × 68 mm、4 層 | STM32F072VBT6、TLV9062 |
| [`exp_b/`](exp_b/) | touch16: 触れる物 16 本の試作 | 135 × 100 mm、4 層 | STM32F072VBT6、TLV9064 |
| [`exp_c/`](exp_c/) | air: 空中の手の位置を距離センサーで読む試作 | 62 × 56 mm、4 層 | STM32L433CCT6、VL53L5CX |

各フォルダ: KiCad プロジェクト（`.kicad_pro`・`.kicad_sch`・`.kicad_pcb`）、部品リスト `BOM.md`、画像 `images/`。ガーバーは含みません。

### 安全

exp_a と exp_b は、電極を通して人の体に弱い電流が流れる回路です。**実機で測っていない試作の設計です。そのまま使わないでください。**

- exp_b の設計上の上限は、全端子の合計で 10 µA 以下（抵抗 1 本が開放・短絡しても）。計算だけで、実測していません。オペアンプの故障は対象外で、その場合は約 33 µA になる計算です。計算は [`exp_b/docs/`](exp_b/docs/)（`python3 fault_sweep.py`）。
- exp_a の設計上の上限は 3.3 µA です（直列の抵抗で制限。実測していません）。
- 10 µA は、基板が電極に出す電流の上限です。人が電極に触れる試験は、バッテリー駆動のノート PC か USB アイソレーターにつないで行ってください（PC の電源アダプターや USB の GND 経由で別の電流経路ができないように）。

### 未確認の点

- USB-C コネクター（HRO TYPE-C-31-M-12）の寸法と口の位置（メーカーの図面を確認できていない）。
- D1（Vishay SMF5V0A）の図面との照合は、設計側だけで、照合側は未確認。
- 照合のあとの小さな変更は、まだ照合していない: exp_c のセンサーのレジスト開口と裏面の配線 2 本、exp_a のシルクの文字 1 つ、2 つのコンデンサの代わりの品（Samsung CL21C222JBFNNNE、Yageo CC1206JRNPO9BN472）の寸法。
- アナログの特性、センサーの熱、カバーの高さ、USB の動作は実機が必要。

### 組み立ての注意

- exp_c の VL53L5CX は手はんだできません（リフローか基板メーカーの実装）。中央パッドのビア 6 個はエポキシ穴埋めを勧めます。
- exp_c のセンサーの真上には、カバーに 12 × 8 mm の穴が要ります。

### ライブラリ

- 回路図と基板には、KiCad 公式ライブラリのシンボルとフットプリントが埋め込まれています（公式ライブラリは CC-BY-SA 4.0、設計に使う場合の例外つき）。
- プロジェクト用のシンボルライブラリ（`.kicad_sym`）は、公式ライブラリからの抜き出しを含むので置いていません。KiCad はシンボルライブラリが無いという警告を出すことがありますが、回路図は開けます。
- `exp_c/exp_c.pretty/ST_VL53L5CX.kicad_mod` は、ST のデータシートの寸法から作ったフットプリントです。

### ライセンス

未設定です。

## English

KiCad data for the three plant-midi prototype boards, made with KiCad 10.0.7.

**Status: schematics and layouts have been independently reviewed. Not ordered yet. No hardware exists, so nothing has been tested.**

| Folder | Purpose | Board | Main parts |
|---|---|---|---|
| [`exp_a/`](exp_a/) | plant: measures two plant contacts and light | 92 × 68 mm, 4 layers | STM32F072VBT6, TLV9062 |
| [`exp_b/`](exp_b/) | touch16: 16 touchable objects | 135 × 100 mm, 4 layers | STM32F072VBT6, TLV9064 |
| [`exp_c/`](exp_c/) | air: reads hand position with a distance sensor | 62 × 56 mm, 4 layers | STM32L433CCT6, VL53L5CX |

Each folder holds the KiCad project (`.kicad_pro`, `.kicad_sch`, `.kicad_pcb`), a parts list `BOM.md`, and renders in `images/`. Gerbers are not included.

### Safety

exp_a and exp_b pass a small current through the human body via the electrodes. **These are untested prototype designs. Do not use them as they are.**

- exp_b is designed to keep the total over all terminals at 10 µA or less, including any single resistor open or short. This is calculated, not measured. An op-amp failure is out of scope (about 33 µA by calculation). See [`exp_b/docs/`](exp_b/docs/) (`python3 fault_sweep.py`).
- exp_a is designed for 3.3 µA or less (limited by series resistors; not measured).
- 10 µA is the upper limit of the current the board puts out to the electrodes. Run any test in which a person touches the electrodes with a battery-powered laptop or through a USB isolator, so that no other current path forms through a power adapter or the USB ground.

### Not verified

- Dimensions and mouth position of the USB-C connector (HRO TYPE-C-31-M-12): the maker drawing could not be checked.
- D1 (Vishay SMF5V0A) against its drawing: checked by the designer only, not by the reviewer.
- Small changes made after review and not yet re-reviewed: the sensor solder-mask openings and two back-side traces on exp_c, one silkscreen label on exp_a, and the dimensions of two substitute capacitors (Samsung CL21C222JBFNNNE, Yageo CC1206JRNPO9BN472).
- Analog behaviour, sensor thermals, cover height and USB operation need real hardware.

### Assembly notes

- The VL53L5CX on exp_c cannot be hand soldered (use reflow or the board maker's assembly). Epoxy filling of the six vias in its center pad is recommended.
- A cover over exp_c needs a 12 × 8 mm opening above the sensor.

### Libraries

- The schematics and boards embed symbols and footprints from the official KiCad libraries (CC-BY-SA 4.0 with an exception for use in designs).
- The per-project symbol libraries (`.kicad_sym`) contain extracts of the official libraries, so they are not included. KiCad may warn that a symbol library is missing; the schematics still open.
- `exp_c/exp_c.pretty/ST_VL53L5CX.kicad_mod` was drawn from the dimensions in ST's datasheet.

### License

Not set.
