[日本語](#日本語) | [English](#english)

## 日本語

touch16 の USB MIDI 仕様 v0（2026-12-11）。信号処理は `core/touch_core.c` で実装・PC テスト済み。USB・設定 CC・保存はファーム側で未実装、実機は未確認。

### 出力
- 16 本のピン（0–15）。触れると Note On、離すと Note Off。ベロシティは固定（既定 90）、Note Off は 64。既定の出力チャンネルは ch1（1 始まり）。
- ピン番号 n の音は、スケールとルートから n 番目の音度（ルート以上、127 まで）。ピンごとに明示のノート（0–127）で上書きできる。
- 起動後の約 1 秒は各ピンのベースラインを測る。この間は無音。

### 検出（`core/` の振る舞い）
- 入力は 100 Hz、ピンごとの値。触れると値が増える向きにそろえる（TSC の生の値が減る向きなら HAL で反転）。
- 主な入力は I/Q 検出（`core/iq_demod`）の振幅。10 ms の 1 フレーム = 1 サンプルとし、`tc_sample_from_iq()` でカウント値に変換する（触れると体を通る電流が増え、振幅が増える）。容量式 TSC は比較用。
- 試作基板 exp-b の既定（方式 A、電極側を励起）は、触れると振幅が**下がる**。その場合は `tc_sample_from_iq_falling()` を使う（方式 B＝素肌側を励起は `tc_sample_from_iq()`）。
- 触れた判定: ベースラインより「オン閾値」（既定 200 カウント）を超える。離した判定: オン閾値の 60 %（10–100 %）を下回る。判定が変わるには連続 3 サンプル（1–20）必要（デバウンス）。
- 触れていない間、ベースラインは緩やかに追従する。60 秒触れたままのピンはベースラインを取り直して離した扱いにする。
- ミュートは発音中のノートを Note Off で終え、その後は何も送らない。

### 設定入力（案・未実装）
設定は ch1 で受信する本機独自の CC。範囲外の値は無視。

| CC | 設定 | 値 | 保存 |
| --- | --- | --- | --- |
| 102 | 選択ピン | 0–15 | しない |
| 103 | 選択ピンのノート | 0–127（明示のノート）。解除は CC104 | する |
| 104 | 選択ピンの明示ノートを解除 | 127 | する |
| 105 | 出力チャンネル | 1–16 | する |
| 106 | ベロシティ | 1–127 | する |
| 107 | オン閾値 | 1–127（× 8 カウント） | する |
| 108 | デバウンス | 1–20 | する |
| 109 | スケール番号 | 0–12（`midi-spec.md` と同じ順） | する |
| 110 | ルート音 | 0–127 | する |
| 111 | ミュート | 0 / 1 | しない |

## English

touch16 USB MIDI spec v0 (2026-12-11). Signal processing is implemented and PC-tested in `core/touch_core.c`. USB, settings CCs and persistence are not implemented in firmware yet; no real-device check.

### Output
- 16 pins (0–15). Touch sends Note On; release sends Note Off. Velocity is fixed (default 90); Note Off velocity is 64. Default channel 1 (one-based).
- Pin n plays the n-th scale degree from the root (up to 127) unless overridden by an explicit note (0–127).
- About 1 s after power-up each pin's baseline is measured; silent meanwhile.

### Detection (behavior of `core/`)
- Input: one value per pin at 100 Hz, oriented so touching increases the value (invert in the HAL if the raw TSC count falls).
- Primary input: the amplitude from the I/Q demodulator (`core/iq_demod`). One 10 ms frame = one sample, converted by `tc_sample_from_iq()` (a touch closes the loop through the body, so amplitude rises). Capacitive TSC is kept for comparison only.
- Prototype exp-b default (method A, electrode-side excitation): a touch makes the amplitude FALL; use `tc_sample_from_iq_falling()` there (method B, skin-side excitation, uses `tc_sample_from_iq()`).
- Touched: value exceeds baseline by the on-threshold (default 200 counts). Released: below 60 % (10–100 %) of the on-threshold. A change needs 3 consecutive samples (1–20) to take effect (debounce).
- While untouched the baseline drifts slowly. A pin held for 60 s is re-baselined and treated as released.
- Mute ends sounding notes with Note Off, then sends nothing.

### Settings input (proposal, not implemented)
Device-specific CCs received on channel 1. Out-of-range values are ignored.

| CC | Setting | Value | Persisted |
| --- | --- | --- | --- |
| 102 | Selected pin | 0–15 | No |
| 103 | Explicit note for the selected pin | 0–127 | Yes |
| 104 | Clear the explicit note of the selected pin | 127 | Yes |
| 105 | Output channel | 1–16 | Yes |
| 106 | Velocity | 1–127 | Yes |
| 107 | On-threshold | 1–127 (× 8 counts) | Yes |
| 108 | Debounce | 1–20 | Yes |
| 109 | Scale | 0–12 (same order as `midi-spec.md`) | Yes |
| 110 | Root note | 0–127 | Yes |
| 111 | Mute | 0 / 1 | No |
