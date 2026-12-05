# AGENTS.md
## 構成 / Layout
- `core/` 信号処理（標準 C、ハード非依存）/ portable C signal processing
- `sim/` 擬似機（MIDI を出す PC 用ツール）/ device simulator
- `web/` 設定ページ（Web MIDI、ビルド不要）/ settings page
## 確認コマンド / Commands
- `make -C core test`（C コンパイラのみ必要 / needs only a C compiler）
## ルール / Rules
- 作業ブランチから PR。main へ直接 push しない / PR from a work branch; never push to main.
- 公開向け文章は和英併記 / public text is bilingual.
- 実機で試していないことを「確認済み」と書かない / never claim real-device checks.
- 他社製ファームのコードを写さない（GPL 回避）/ do not copy any third-party firmware code.
