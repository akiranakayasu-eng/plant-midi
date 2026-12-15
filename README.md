[日本語](#日本語) | [English](#english)

## 日本語
植物と、触れる物で演奏する USB MIDI 楽器の自作プロジェクト。基板とファームはフルスクラッチ。信号処理は PC でテストできる標準 C のライブラリ（`core/`）、設定は Web MIDI のブラウザページ（`web/`）。商標・外観の複製はしない。
擬似機: `make sim-test` / `sim/plant_sim --csv sim/data/plant150.csv --smf out.mid`（実機なしで MIDI イベントと標準 MIDI ファイルを出す。設計方針は `docs/design-policy.md`）。
基板の KiCad データは [`hardware/`](hardware/)。
PC 受信アプリ: [`app/`](app/)（仕様 `docs/app-spec-v0.md`）。
状態: 立ち上げ中。

## English
A from-scratch DIY USB MIDI instrument played by plants and touchable objects. Board and firmware are original. Signal processing is a portable C library testable on a PC (`core/`); settings are a Web MIDI browser page (`web/`). No trademarks or product looks are copied.
Simulator: `make sim-test` / `sim/plant_sim --csv sim/data/plant150.csv --smf out.mid` (emits MIDI events and a Standard MIDI File without hardware; see `docs/design-policy.md`).
KiCad data for the boards is in [`hardware/`](hardware/).
PC receiver app: [`app/`](app/) (spec `docs/app-spec-v0.md`).
Status: starting up.
