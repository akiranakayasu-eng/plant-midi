[日本語](#日本語) | [English](#english)

## 日本語
- PC 受信アプリ（仕様: `../docs/app-spec-v0.md`）。コマンド: `npm ci`、`npm run check:base`、`npm run typecheck`、`npm test`、`npm run build:shell`。
- 絶対ルール（Akira さん 2026-12-11）: nodebase と ui-core は**パッケージとして版固定**（`package.json` のコミット固定）で取り込む。違いはプラグイン（`packages/plantmidi`）で足し、基盤にアプリ名・アプリ固有の処理を入れない。基盤を直したいときは nodebase 側を直して版を上げる（ここに複製や上書きを作らない）。アプリ固有の設定は `app.plantmidi`。見た目・操作の試験は基盤側、プラグインの試験はここ。検査（`tools/check-boundary.sh`）を回避しない。
- UI: 素の HTML ボタンを使わず nodebase の Controls を使う。ボタンを押しても他の部品の位置は動かない（STAB1）。文言は英語既定で日英切替。
- 共有予定の部品（`packages/assistant-chat`、`packages/vision-points`）はアプリ名を入れない。依存は plantmidi → 共有の一方向。

## English
- PC receiver app (spec: `../docs/app-spec-v0.md`). Commands: `npm ci`, `npm run check:base`, `npm run typecheck`, `npm test`, `npm run build:shell`.
- Hard rule (Akira, 2026-12-11): nodebase and ui-core are embedded **as pinned packages** (commit pin in `package.json`). Differences are plugins (`packages/plantmidi`); the base never gets app names or app logic. To change the base, fix nodebase and bump the pin (no copies or overrides here). App settings live in `app.plantmidi`. Look/interaction tests belong to the base, plugin tests here. Never evade `tools/check-boundary.sh`.
- UI: use nodebase Controls, not raw HTML buttons; pressing a button never moves other parts (STAB1); English by default with a ja/en switch.
- Parts meant to be shared (`packages/assistant-chat`, `packages/vision-points`) carry no app names; dependency is one way: plantmidi → shared.
