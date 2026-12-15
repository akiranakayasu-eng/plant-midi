[日本語](#日本語) | [English](#english)

## 日本語

# PC 受信アプリ 仕様 v0（案、2026-12-15）

状態: 案。Akira さんの方向確認のあとに実装する。事実（リポジトリの docs）と、私の決定・推測を分けて書く。

### 1. 何を作るか
複数の plant-midi 基板（plant・touch16・air・prox）から USB MIDI でセンサー情報を受け取り、音楽にして鳴らす PC アプリ。さらに、複数カメラ（ウェブカメラ・深度カメラ）で作るライブ 3D（ボクセルまたは点群）に、センサーの取り付け位置を重ねて「どのあたりを感じているか」を見せるモードと、Claude API とのチャットを持つ。

### 2. 土台（決定、絶対ルール 8 に従う）
- nodebase と ui-core を**パッケージとして版固定**で組み込む（コミット固定）。基盤は直さずプラグインで足す。基盤を改良したくなったら nodebase 側を直して版を上げる。アプリ内に複製しない。
- アプリ固有の設定は `app.plantmidi` に持つ（基盤は中身を知らず保存・読み込みする）。
- Electron 製（Web MIDI・カメラ・WebGL を使える。ネイティブ依存を増やさない）。置き場所はこのリポジトリの `app/`（public なので文書は和英併記）。
- 試験: 見た目・操作は基盤側。プラグインの試験（信号→音符、座標変換など）はこのアプリ側。

### 3. プラグインの分け方
| プラグイン | 役割 | 共有か |
|---|---|---|
| `plantmidi-input`（センサー受信） | Web MIDI で各基板を別の入力として受ける。基板の種類を判別し、Note・CC90・Pitch Bend・CC を「センサーのイベント」（基板 ID、種類、値、時刻）に正規化。**疑似センサー**（`sim/` の CSV 再生、手動スライダ）も同じ口に流す | アプリ固有 |
| `plantmidi-music`（音楽出力） | イベント→音符（スケール・音域・ホールド。基板側と同じ規則を PC 側にも持ち、基板が素の値を出す場合にも使える）。**出力は差し替えられる口** `MusicSink`（`send(noteEvents)`）。最初の実装は 3 つ: ①内蔵の簡易シンセ（WebAudio、これだけで鳴る）②MIDI 出力（Web MIDI。IAC バス等へ。Ableton・ソフト音源・Max に届く）③ログ。OSC（TouchDesigner・Max）は同じ口に後から足す（仕様は先） | アプリ固有（口の型だけ汎用） |
| `vision-points`（カメラ・点群） | 複数カメラの入力を `PointSource`（フレームごとの点列 xyz＋色）にそろえ、ボクセル化または点群で描く。カメラごとの位置・向きの設定、重ね合わせ | 汎用（泡など他アプリでも使える） |
| `plantmidi-sensormap`（取り付け位置） | 基板・電極ごとの取り付け位置（3D 座標、向き）と感知の範囲（種類ごとに形: plant＝触れた点、air＝ToF 8×8 の視野 65°、prox＝近づく球状など）を設定し、点群の上に重ねて表示。値が大きいほど光る | アプリ固有 |
| `assistant-chat`（Claude チャット） | アシスタントのパネル。会話、道具（tool use）の呼び出し、履歴。**アプリは道具の一覧と文脈だけを渡す**。API キーは本体側（main）で保管し、画面側・保存ファイルには出さない | **共有**（Bubble Display と同じ部品。下記） |
| `plantmidi-app` | 上をつなぐ設定（`app.plantmidi`）、画面の既定配置、プリセット | アプリ固有 |

### 4. 深度カメラ・点群の現実的な道（推測、実機で確かめる）
- ウェブカメラ: ブラウザの標準 API で取れる。1 台なら単眼の深度推定、2 台以上なら校正してから三角測量（精度は部屋と校正次第）。
- 深度カメラ（RealSense・Kinect 系など）: ブラウザからは深度が素直に取れない機種が多い。**別プロセス（小さなブリッジ）がフレームを WebSocket で送る**形にして、`PointSource` の 1 種類として扱う。機種は Akira さんの手元の機材で決める（未確認）。
- 最初は疑似の点群（動く点の雲）で全体を動かし、実カメラは第 2 段階で足す。

### 5. チャットの共有プラグイン（Bubble Display と共通）
- 形: `AssistantHost { registerTool({name, description, inputSchema, run}), setContextProvider(fn), transport }`。道具はアプリのプラグインが登録する（例: plant-midi は「スケールを変える」「この電極の感度を上げる」、泡は「パターンを作る」）。
- 実行は main 側の薄い中継（Claude API を呼ぶ）。キーは OS の保管庫か環境変数。道具の実行は画面側で、設定を変える道具は Undo の 1 手にする。
- 置き場所: 最初はこのアプリ内で境界を分けて作り（`app/packages/assistant-chat`、アプリ名を入れない）、安定したら nodebase に別 PR で移す。Bubble Display のスレッドと型をそろえる（連絡済み）。合意した追加（12/15）: ①道具は「何を変えるか」の一覧を返し、人が押して適用する 2 段にできる ②1 回の指示で複数の道具を呼んでも取り消しは 1 つ ③実機へ送る道具は置かない（送信は各アプリのアーム機構を通す）。式言語は後で別の共有部品にする。

### 6. 段階
1. **第 1 段階**: 疑似センサー＋実 MIDI 受信 → 音楽（内蔵シンセ・MIDI 出力）、センサーの値を見るパネル、保存。実機が無くても動く。
2. 第 2 段階: 点群モード（疑似→ウェブカメラ→深度ブリッジ）と取り付け位置の可視化。
3. 第 3 段階: チャット（共有プラグイン）、OSC などの出力追加。

### 7. 小さな決定（私が決めた）
置き場所は plant-midi の `app/`。出力は MIDI を先に。画面の文言は英語を既定で日英切替（nodebase の決まり）。

### 8. 未確認
手元の深度カメラの機種。基板が実際に出す値の分解能（実機待ち）。MIDI 出力の仮想ポートは macOS は IAC、Windows は別ソフトが要る。

## English

# PC receiver app — spec v0 (proposal, 2026-12-15)

Status: proposal; implementation starts after Akira confirms the direction. Facts come from the repo docs; decisions and guesses are marked as such.

### 1. Goal
A PC app that receives sensor data over USB MIDI from several plant-midi boards (plant, touch16, air, prox) and plays music from it. It also has a mode that builds a live 3D view (voxels or point cloud) from several cameras (webcam / depth camera) and overlays where each sensor is mounted and what it senses, plus a chat with the Claude API.

### 2. Foundation (decided; hard rule 8)
- nodebase and ui-core are embedded **as pinned packages** (commit pin). Differences are added as plugins; to improve the base, fix nodebase and bump the version. No copies inside the app.
- App settings live in `app.plantmidi`.
- Electron (Web MIDI, cameras and WebGL; no extra native dependencies). Location: `app/` in this repo (public, so docs are bilingual).
- Tests: look/interaction in the base; plugin tests (signal→notes, coordinate transforms) in this app.

### 3. Plugins
| Plugin | Role | Shared? |
|---|---|---|
| `plantmidi-input` | Web MIDI input per board; detects board type; normalises Note / CC90 / Pitch Bend / CC into sensor events (board id, kind, value, time). **Simulated sensors** (CSV replay from `sim/`, manual sliders) feed the same port | app |
| `plantmidi-music` | Events → notes (scale, range, hold; same rules as the firmware). **Swappable output port** `MusicSink`; first three sinks: built-in WebAudio synth, MIDI out (IAC etc. → Ableton / software synths / Max), log. OSC (TouchDesigner / Max) later on the same port | app (port type generic) |
| `vision-points` | Normalises multiple cameras to a `PointSource` (xyz + colour per frame); voxel or point-cloud rendering; per-camera pose; alignment | generic |
| `plantmidi-sensormap` | Mount position/orientation per board/electrode and its sensing footprint (touch = point, air = 65° ToF 8×8 field, prox = sphere); overlay on the cloud, glowing with value | app |
| `assistant-chat` | Claude chat panel with tool use. **The app only supplies tools and context.** API key kept in main, never in the renderer or saved files | **shared** with Bubble Display |
| `plantmidi-app` | Wiring, `app.plantmidi`, default layout, presets | app |

### 4. Depth cameras / point clouds (guesses; verify on hardware)
Webcam: standard browser API; monocular depth for one, calibrated triangulation for two or more. Depth cameras: browsers rarely expose depth, so a small bridge process streams frames over WebSocket as one `PointSource` kind. Model depends on what Akira owns (unknown). First run on a synthetic cloud; real cameras in stage 2.

### 5. Shared chat plugin
`AssistantHost { registerTool, setContextProvider, transport }`; tools registered by each app's plugins. Built first inside this app behind a boundary (`app/packages/assistant-chat`, no app names), then moved into nodebase in a separate PR once stable. Types aligned with the Bubble Display thread. Agreed additions (Bubble Display, 12/15): (1) a tool's `run` may return a list of proposed changes that a person applies (propose/apply two-step); (2) several tool calls from one instruction undo as one step; (3) no tool sends signals to hardware; sending goes through each app's arm mechanism. The expression language (value from x,y,z,t) will be a separate shared part later.

### 6. Stages
1) simulated + real MIDI → music, sensor panel, save; 2) point-cloud mode + mounting overlay; 3) chat, OSC.

### 7. Small decisions (mine)
Location `app/`; MIDI output first; UI strings English by default with ja/en switch.

### 8. Unverified
The depth camera model; real board value resolution (hardware pending); virtual MIDI ports need IAC on macOS and extra software on Windows.
