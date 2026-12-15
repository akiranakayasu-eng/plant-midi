[日本語](#日本語) | [English](#english)

## 日本語

# Azure Kinect 2 台での点群モード 方針 v0（2026-12-15、案）

Akira さんの「Kinect Azure を 2 台」を前提にした第 2 段階の設計。事実は出典つき、推測は「推測」と書く。

### 事実
- Azure Kinect DK は生産終了。Microsoft は、同じ深度モジュールの Orbbec Femto Bolt への移行を勧め、Orbbec の SDK に Azure Kinect SDK の互換ラッパーがある。SDK のダウンロードは続くが更新は止まる。出典: [Microsoft Tech Community](https://techcommunity.microsoft.com/t5/mixed-reality-blog/microsoft-s-azure-kinect-developer-kit-technology-transfers-to/ba-p/3899122)。
- 2 台以上は 3.5 mm の同期ケーブル（Sync Out → Sync In）でつなぎ、先頭が master になる。デイジーチェーンで master 1＋subordinate 8 まで。1 台の Kinect に USB のホストコントローラーを 1 つ専有させるのがよく、アクティブ延長ケーブルは遅延の原因。出典: [Microsoft Learn: Synchronize multiple Azure Kinect DK devices](https://learn.microsoft.com/azure/kinect-dk/multi-camera-sync)。
- 未確認: Azure Kinect SDK と Orbbec ラッパーの macOS 対応（検索で確認できず。公式は Windows と Linux の記載が基本のはず）。手元の Kinect が Azure Kinect DK か Femto Bolt か。

### Mac で使えるか（2026-12-15 調べ）
- 事実: Microsoft の SDK は Mac 非対応のまま。要望の Issue（#388）は 2019 年に Feedback へ回され、リポジトリは 2024-08-22 にアーカイブされた。深度エンジンは Microsoft の非公開部品で、公開の予定はない。出典: [Issue #388](https://github.com/microsoft/Azure-Kinect-Sensor-SDK/issues/388)、[Microsoft Q&A](https://learn.microsoft.com/en-us/answers/questions/1303648/azure-kinect-sdk-is-unmaintained)。
- 事実: 非公式に Mac で動かす道が最近できている。[dk-link](https://github.com/fcjr/dk-link)（MIT、Mac のメニューバーアプリ。深度・赤外線・カラーを libusb と Metal で読み、TouchDesigner・Syphon・OSC へ出す。libk4a 互換の C コアつき。複数台とホットプラグは「動く」と書いてある）と、実験的な [mac-kinect](https://github.com/zapplebee/mac-kinect)。dk-link の注意: Apple シリコンか Intel かの記載なし、2 台の同期ケーブルの扱いは記載なし、深度の精度は作者の 1 台で測った値で個体ごとの校正が要るかもしれない。私はまだ動かしていない。
- 推測: dk-link は新しく（© 2026）実績が少ない。仕事の本線にはせず、試す価値がある道として扱う。

### 比べた 3 つの道
| 道 | 内容 | 評価 |
|---|---|---|
| (a) おすすめ（本線） | 同じ LAN の Windows か Linux の機械に 2 台をつなぎ、公式の SDK で読み、点群を Mac のアプリへ送る橋渡し | 公式対応・同期ケーブルが使える。機械が 1 台要る（小さな Linux 機でもよい。Akira さんの手元の候補は要確認） |
| (b) 試す（脇） | Mac に直接つなぎ dk-link（または libk4a 互換コア）で読む | 機械が増えない。未成熟なので、まず 1 台で実点群が出るかを試す（2b）。同期ケーブルが使えないなら 2 台目は (a) |
| (c) 替える | Orbbec Femto Bolt（同じ深度モジュール）、RealSense など | すでに 2 台持っているので買い足さない。Mac 対応は Orbbec・RealSense とも今回確認できていない |

### 位置合わせ（キャリブレーション）と同期の要否
- 位置合わせは必須（どの道でも）。2 台の相対位置は、両方から見える板で出し、点群どうしの追い込みで仕上げる。値は `app.plantmidi` に保存。
- 同期は、2 台の視野が重なるなら推奨（推測: 2 台の赤外線が干渉して深度が乱れるため。Microsoft の同期ケーブルの手順が前提）。視野が重ならない配置なら不要。同期ケーブルが使えるのは (a) が確実。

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

### Can it run on a Mac? (researched 2026-12-15)
- Fact: Microsoft's SDK still has no macOS support. The request (#388) was sent to the feedback forum in 2019 and the repo was archived on 2024-08-22. The depth engine is proprietary with no plan to open it. Sources: [Issue #388](https://github.com/microsoft/Azure-Kinect-Sensor-SDK/issues/388), [Microsoft Q&A](https://learn.microsoft.com/en-us/answers/questions/1303648/azure-kinect-sdk-is-unmaintained).
- Fact: unofficial Mac paths have appeared recently: [dk-link](https://github.com/fcjr/dk-link) (MIT; a macOS menu-bar app reading depth/IR/colour via libusb and Metal, outputting to TouchDesigner, Syphon and OSC, with a libk4a-compatible C core; its page says multiple cameras and hotplug work) and the experimental [mac-kinect](https://github.com/zapplebee/mac-kinect). Caveats for dk-link: no stated Apple-silicon/Intel support, nothing on the two-camera sync cable, depth accuracy measured on the author's one unit (yours may need its own calibration). I have not run it.
- Guess: dk-link is new (© 2026) with little track record; treat it as a side trial, not the main line.

### Three options compared
| Option | What | Verdict |
|---|---|---|
| (a) recommended (main) | Both cameras on a Windows or Linux machine on the same LAN, read with the official SDK, points streamed to the Mac app | Officially supported; sync cable works. Needs one machine (a small Linux box is fine; which machine Akira has is to be confirmed) |
| (b) trial (side) | Plug into the Mac directly and read via dk-link (or its libk4a-compatible core) | No extra machine. Immature: first see whether one camera gives a real cloud (2b). If the sync cable is unsupported, the second camera goes via (a) |
| (c) replace | Orbbec Femto Bolt (same depth module), RealSense, etc. | You already own two, so no purchase. Mac support of Orbbec and RealSense was not confirmed here |

### Alignment (calibration) and sync
- Calibration is required on every path: get the relative pose with a board both cameras see, refine by point-cloud registration; stored in `app.plantmidi`.
- Sync is recommended when the two fields of view overlap (guess: the two IR projectors interfere; Microsoft's sync-cable procedure assumes it). Not needed if the views do not overlap. The sync cable is certain only on (a).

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
