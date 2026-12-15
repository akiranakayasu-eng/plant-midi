[日本語](#日本語) | [English](#english)

## 日本語

# Azure Kinect 2 台での点群モード 方針 v0（2026-12-15、案）

Akira さんの「Kinect Azure を 2 台」を前提にした第 2 段階の設計。事実は出典つき、推測は「推測」と書く。

### 事実
- Azure Kinect DK は生産終了。Microsoft は、同じ深度モジュールの Orbbec Femto Bolt への移行を勧め、Orbbec の SDK に Azure Kinect SDK の互換ラッパーがある。SDK のダウンロードは続くが更新は止まる。出典: [Microsoft Tech Community](https://techcommunity.microsoft.com/t5/mixed-reality-blog/microsoft-s-azure-kinect-developer-kit-technology-transfers-to/ba-p/3899122)。
- 2 台以上は 3.5 mm の同期ケーブル（Sync Out → Sync In）でつなぎ、先頭が master になる。デイジーチェーンで master 1＋subordinate 8 まで。1 台の Kinect に USB のホストコントローラーを 1 つ専有させるのがよく、アクティブ延長ケーブルは遅延の原因。出典: [Microsoft Learn: Synchronize multiple Azure Kinect DK devices](https://learn.microsoft.com/azure/kinect-dk/multi-camera-sync)。
- 未確認: Azure Kinect SDK と Orbbec ラッパーの macOS 対応（検索で確認できず。公式は Windows と Linux の記載が基本のはず）。手元の Kinect が Azure Kinect DK か Femto Bolt か。

### 取得の道（おすすめ: 別プロセスの橋渡し）
ブラウザ（本アプリ）は Kinect の深度を直接取れない。**小さな橋渡しプログラム**が 2 台を読み、点を WebSocket で本アプリへ送る。本アプリ側は `PointSource` の 1 種類として受ける（疑似点群・ウェブカメラと同じ口）。
| 案 | 内容 | 評価 |
|---|---|---|
| A（おすすめ） | Windows PC（または Linux）に橋渡し（k4a、または Orbbec SDK の k4a ラッパー）。LAN で本アプリ（Mac でも可）へ送る | 公式対応の道。2 台を同期ケーブルでつなげる。Mac を使うなら LAN 越し |
| B | 本アプリと同じ Windows PC に橋渡し | 1 台で完結。USB コントローラーを 2 つ確保できるか要確認 |
| C | Mac に直接つなぐ | 推測: 公式対応が確認できず、おすすめしない |

### 2 台の位置合わせと統合（推測。実機で確かめる）
1. 同期ケーブルで時刻をそろえる（master＋subordinate）。深度モードは同期が決めた間隔で撮る。
2. キャリブレーション: 両方から見える板（チェッカーボードか ArUco）を撮り、2 台の相対位置（外部パラメータ）を出す。足りなければ点群どうしの位置合わせ（ICP）で追い込む。値は `app.plantmidi` に保存。
3. 統合: 2 台の点を共通の座標へ変換し、ボクセル（格子）に間引いて 1 つの点群にする。2 台の赤外線は互いに干渉しうる（推測。同期でずらす設定が要る）。
4. 取り付け位置: センサー基板の位置と感知範囲を同じ座標に置く（`plantmidi-sensormap`）。取り付け位置の入力は、点群上でクリックして置く方式を第一候補にする。

### 段階
- 2a: `PointSource` の口と、疑似の 2 台分の点群、ボクセル／点群の描画、取り付け位置の表示（Kinect なしで動く）。
- 2b: 橋渡しの試作（Windows）と、1 台の実点群。
- 2c: 2 台のキャリブレーションと統合。

## English

# Point-cloud mode with two Azure Kinects — plan v0 (2026-12-15, proposal)

Design for stage 2 given "two Azure Kinects". Facts carry sources; guesses are labelled.

### Facts
- Azure Kinect DK is out of production. Microsoft points to Orbbec's Femto Bolt (same depth module) and Orbbec's SDK ships a compatibility wrapper for the Azure Kinect SDK; the SDK stays downloadable but is no longer updated. Source: [Microsoft Tech Community](https://techcommunity.microsoft.com/t5/mixed-reality-blog/microsoft-s-azure-kinect-developer-kit-technology-transfers-to/ba-p/3899122).
- Multiple devices are chained with 3.5 mm sync cables (Sync Out → Sync In); the first is master; daisy chain supports one master plus up to eight subordinates. Give each Kinect its own USB host controller; active USB extension cables add latency. Source: [Microsoft Learn](https://learn.microsoft.com/azure/kinect-dk/multi-camera-sync).
- Unverified: macOS support of the Azure Kinect SDK and the Orbbec wrapper; whether Akira's units are Azure Kinect DK or Femto Bolt.

### Capture (recommended: a separate bridge process)
A browser app cannot read Kinect depth directly. A **small bridge program** reads both devices and streams points over WebSocket; the app consumes them as one `PointSource` kind (same port as the synthetic cloud and webcams).
| Option | What | Verdict |
|---|---|---|
| A (recommended) | Bridge on a Windows (or Linux) PC using k4a or Orbbec's k4a wrapper; LAN to the app (a Mac is fine) | Officially supported path; both devices on sync cables |
| B | Bridge on the same Windows PC as the app | One machine; needs two USB controllers |
| C | Plug directly into a Mac | Guess: no confirmed official support; not recommended |

### Two-device alignment and fusion (guesses; verify on hardware)
1) Sync cable for timing. 2) Calibrate with a board both can see (checkerboard / ArUco) to get relative pose; refine by ICP if needed; stored in `app.plantmidi`. 3) Fuse: transform to one frame and voxel-downsample; the two IR projectors may interfere (guess; needs the sync offset setting). 4) Place sensor boards and footprints in the same frame; click-to-place on the cloud is the first candidate.

### Stages
2a: `PointSource` port, synthetic two-camera cloud, voxel/point rendering, mounting overlay (no Kinect needed). 2b: Windows bridge prototype with one real camera. 2c: two-camera calibration and fusion.
