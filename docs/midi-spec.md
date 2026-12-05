[日本語](#日本語) | [English](#english)

## 日本語

### USB MIDI 出力

- 植物の既定チャンネルは ch1、光は ch2。どちらも設定 CC で ch1–16 に変更できる。チャンネル番号は 1 始まりで表記する。
- 植物は Note On、Note Off、CC90 を出力する。CC90 は植物の強さを 0–127 で表し、0 が最小、127 が最大。
- 光は CC114 で選んだモードに応じて Note On / Note Off または Pitch Bend を出力する。Pitch Bend は 0–16383 の 14 ビット値で、8192 が中央。
- Note On と Note Off のベロシティはともに 1–127。ノート終了には Note Off を送る。
- 起動直後の約 90 秒は入力を校正する。この間は、植物と光のどちらからも MIDI メッセージを送らない。

### USB MIDI 設定入力

以下は本機独自の Control Change。設定は常に ch1 で受信するため、出力チャンネルを変えても設定の送信先は変わらない。表の範囲外の値と未割り当ての CC 115–119 は無視する。「保存する」の設定値は電源を切っても保持される。

| CC | 設定 | 受信値と意味 | 保存 |
| --- | --- | --- | --- |
| 102 | 入力フィルタ | 1–50。移動平均のサンプル数（50 Hz） | する |
| 103 | 最大ベロシティ | 1–127。最小ベロシティ以上 | する |
| 104 | 最小ベロシティ | 1–127。最大ベロシティ以下 | する |
| 105 | ヒューマナイズ | 0 = オフ、1 = オン | する |
| 106 | ノート長（Hold） | 1–127。1 単位は 20 ms（20–2540 ms） | する |
| 107 | 同じ音の最小間隔 | 0–127。同じ音の Note On 間の最小時間。1 単位は 20 ms（0–2540 ms） | する |
| 108 | スケール番号 | 0–12。下表の番号 | する |
| 109 | ルート音 | 0–127。MIDI ノート番号（60 = C4） | する |
| 110 | 音域 | 0–127。ルートから上への半音数。上限の MIDI ノート番号は 127 | する |
| 111 | ミュート | 0 = 解除、1 = 有効。有効化時に発音中のノートを終了し、その後は MIDI 出力を停止 | しない |
| 112 | 植物の出力チャンネル | 1–16。既定値は 1 | する |
| 113 | 光の出力チャンネル | 1–16。既定値は 2 | する |
| 114 | 光の出力モード | 0 = Note、1 = Pitch Bend。既定値は 0 | する |

CC103 または CC104 を受信するたびに、新しい値と現在のもう一方の値を比較する。下限が上限を超える場合は受信した CC を無視し、現在の上下限を保持する。ミュートは起動時に解除される。

### スケール

音程はルートからの半音数で、上のオクターブでは各値に 12 を足す。平調子はルートを C としたとき C–D–E♭–G–A♭ となる配列を使う。

| 番号 | 名前 | 音程（半音） |
| --- | --- | --- |
| 0 | Major | 0, 2, 4, 5, 7, 9, 11 |
| 1 | Natural minor | 0, 2, 3, 5, 7, 8, 10 |
| 2 | Chromatic | 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11 |
| 3 | Pentatonic major | 0, 2, 4, 7, 9 |
| 4 | Pentatonic minor | 0, 3, 5, 7, 10 |
| 5 | Mixolydian | 0, 2, 4, 5, 7, 9, 10 |
| 6 | Dorian | 0, 2, 3, 5, 7, 9, 10 |
| 7 | Minor blues | 0, 3, 5, 6, 7, 10 |
| 8 | Hirajoshi（平調子） | 0, 2, 3, 7, 8 |
| 9 | Whole tone | 0, 2, 4, 6, 8, 10 |
| 10 | Lydian | 0, 2, 4, 6, 7, 9, 11 |
| 11 | Phrygian | 0, 1, 3, 5, 7, 8, 10 |
| 12 | Harmonic minor | 0, 2, 3, 5, 7, 8, 11 |

## English

### USB MIDI output

- Plant defaults to channel 1 and light to channel 2. Each is configurable with a settings CC from channel 1 through 16. Channel numbers are one-based.
- Plant sends Note On, Note Off, and CC90. CC90 reports plant intensity on a scale of 0–127, with 0 lowest and 127 highest.
- Light sends Note On / Note Off or Pitch Bend, depending on the mode selected with CC114. Pitch Bend is a 14-bit value from 0 to 16383 with center at 8192.
- Note On and Note Off both use velocities of 1–127. The device sends Note Off to end a note.
- The device calibrates its inputs for about 90 seconds after startup. Neither plant nor light sends MIDI during calibration.

### USB MIDI settings input

These Control Change messages are device-specific. The device always receives settings on channel 1, regardless of its configured output channels. It ignores out-of-range values and unassigned CCs 115–119. Settings marked as persisted survive a power cycle.

| CC | Setting | Received value and meaning | Persisted |
| --- | --- | --- | --- |
| 102 | Input filter | 1–50. Moving-average window in samples (50 Hz) | Yes |
| 103 | Maximum velocity | 1–127. Must be at least the minimum velocity | Yes |
| 104 | Minimum velocity | 1–127. Must be at most the maximum velocity | Yes |
| 105 | Humanize | 0 = off, 1 = on | Yes |
| 106 | Note length (Hold) | 1–127. One unit is 20 ms (20–2540 ms) | Yes |
| 107 | Minimum same-note interval | 0–127. Minimum time between Note On messages for the same pitch. One unit is 20 ms (0–2540 ms) | Yes |
| 108 | Scale index | 0–12. Index in the table below | Yes |
| 109 | Root note | 0–127. MIDI note number (60 = C4) | Yes |
| 110 | Note range | 0–127. Semitones above the root, capped at MIDI note 127 | Yes |
| 111 | Mute | 0 = unmuted, 1 = muted. Engaging mute ends sounding notes and then suppresses MIDI output | No |
| 112 | Plant output channel | 1–16. Defaults to 1 | Yes |
| 113 | Light output channel | 1–16. Defaults to 2 | Yes |
| 114 | Light output mode | 0 = Note, 1 = Pitch Bend. Defaults to 0 | Yes |

On receiving CC103 or CC104, the device compares the incoming value with the current value of the other bound. If the minimum would exceed the maximum, it ignores the incoming CC and retains both current bounds. The device starts unmuted.

### Scales

Intervals are semitones from the root. Add 12 to each interval for the next octave. The Hirajoshi intervals correspond to C–D–E♭–G–A♭ with C as the root.

| Index | Name | Intervals (semitones) |
| --- | --- | --- |
| 0 | Major | 0, 2, 4, 5, 7, 9, 11 |
| 1 | Natural minor | 0, 2, 3, 5, 7, 8, 10 |
| 2 | Chromatic | 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11 |
| 3 | Pentatonic major | 0, 2, 4, 7, 9 |
| 4 | Pentatonic minor | 0, 3, 5, 7, 10 |
| 5 | Mixolydian | 0, 2, 4, 5, 7, 9, 10 |
| 6 | Dorian | 0, 2, 3, 5, 7, 9, 10 |
| 7 | Minor blues | 0, 3, 5, 6, 7, 10 |
| 8 | Hirajoshi | 0, 2, 3, 7, 8 |
| 9 | Whole tone | 0, 2, 4, 6, 8, 10 |
| 10 | Lydian | 0, 2, 4, 6, 7, 9, 11 |
| 11 | Phrygian | 0, 1, 3, 5, 7, 8, 10 |
| 12 | Harmonic minor | 0, 2, 3, 5, 7, 8, 11 |
