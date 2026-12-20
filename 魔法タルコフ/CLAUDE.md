# 魔法タルコフ — Claude 作業ガイド

## 基本方針：コネクタ（MCP）を最優先で使う

このプロジェクトでは、手作業の再現やファイルの手書きより **接続済みのコネクタを直接使う** ことを基本とする。

- 作業を始める前に、その作業に合うコネクタがないか確認する（迷ったら `session_connectors_status` で一覧を見る）。
- ツールが deferred（未ロード）なら ToolSearch で **必要なものをまとめて** ロードしてから使う。
- 外部アプリ（Blender / Blockbench / Minecraft）を操作するときは、**まず状態を読み取ってから** 変更する。推測で値を決めない。
- 破壊的な変更（削除・上書き・ワールド改変）は、バックアップ・確認を取ってから行う。
- コネクタが接続できない・失敗したときは、黙って別の手段に切り替えず、ユーザーに状況を伝える。

## 接続済みコネクタ一覧（2026-12-20 確認）

| コネクタ | 用途 | 使いどころ |
|---|---|---|
| **Blender** | 3D モデリング・レンダリング | メッシュ作成/編集、マテリアル、レンダ、スクショ確認。`get_objects_summary` で状態確認 → 操作。`execute_blender_code` は専用ツールで足りないときの最終手段 |
| **blockbench** | Minecraft 系モデル・テクスチャ・アニメーション | モデル作成（Java Block/Item, Bedrock, Modded Entity, Generic 等）、ペイント、アニメーション。`get_capabilities` → `list_modes` / `set_mode` でモード切替してから操作 |
| **stonecut-map-builder** | ローカル Minecraft Java テストサーバー操作 | マップ・建築・データパック・コマンド実行。必ず `status` から始める。大きな変更前は `backup_world`、各ステップを `read_blocks` で確認。EULA 同意はユーザー本人のみ |
| **context7** | ライブラリ/フレームワークの最新ドキュメント | ライブラリ・API・CLI を使うコードを書く前、仕様を答える前に必ず参照 |
| **serena** | コードのシンボル単位の解析・編集 | コード作業の開始時に `initial_instructions` を読む。大きなコードベースの探索・リファクタに使う |
| **claude-artifacts** | 共有用ページ（資料・ダッシュボード・プロトタイプ等） | 設計書、仕様のビジュアル、他人に見せる成果物の公開 |
| **Claude Docs** | 共同編集ドキュメント | 企画書・仕様書など残して共有する文書 |
| **claude-platform docs** | Claude API / SDK の公式ドキュメント | ゲーム内で Claude API を使う場合などに参照 |
| **scheduled-tasks** | 定期・予約タスク | 定期ビルド・定期チェックなど |

このほかに、アプリ内ブラウザ（`mcp__Claude_Browser__*`）、Chrome 拡張（`mcp__claude-in-chrome__*`）、デスクトップ操作（`mcp__computer-use__*`）も使える。専用コネクタがないアプリだけデスクトップ操作で扱う。

## ワークフロー例

- **モデル制作**：Blockbench（ボクセル系モデル/アニメ）か Blender（ハイポリ・レンダ）でコネクタから直接作成 → スクリーンショットで見た目を確認 → エクスポート。
- **ゲーム内確認**：stonecut-map-builder のテストサーバーで配置・コマンド検証 → `read_blocks` / `read_entities` で結果確認。
- **コード**：serena で構造を把握 → context7 で使うライブラリの最新仕様を確認 → 実装。
- **資料化**：仕様や進捗は claude-artifacts / Claude Docs にまとめて共有できる形にする。

## チュートリアルマップ

- 生成スクリプト：`tools/tutorial-map/gen.mjs`（地形・図書館・チュートリアル進行をデータパック `maho_tutorial` として書き出す）
- 再生成：`node tools/tutorial-map/gen.mjs <world フォルダ>` → サーバーで `reload` → `function maho:build` → `function maho:reset`
- やり直し（テスト用）：`function maho:reset`
- 配布用にまとめる：stonecut の `backup_world` でバックアップを取る → `node tools/tutorial-map/package.mjs <バックアップ> dist/tutorial-map` → `tar -a -c -f dist/MahoTarkov_Tutorial.zip -C dist/tutorial-map MahoTarkov_Tutorial README.txt`
- MOD 機能（グリッドインベントリ・魔法詠唱）は未実装のため、バニラの代用品と「開発中」表示で仮置きしている。MOD 実装後に差し替える。
- stonecut は Forge 非対応。バニラ 1.20.1 サーバーで作り、ワールドを Forge 環境へコピーして使う。

## 環境メモ

- Blockbench 5.2.4（デスクトップ版、MCP プラグイン 1.10.1）
- Java：8 / 17 / 25 がインストール済み（Minecraft のバージョンに合わせて選ぶ）
- stonecut のサーバーフォルダ：`C:\Users\r-tho\stonecut-map-builder\servers`（テストサーバーはまだ作っていない）
