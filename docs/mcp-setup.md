# AILP MCP 2 — 会話からの運用

既存UIを維持し、実装済みのクライアント・LP・Google設定・解析・修正・公開・アクセス権をMCPから操作する。デモの広告運用・本部管理・初期制作画面はAPIの実装済み機能として扱わない。

## 接続

URL: `https://dec-site.netlify.app/ailp-mcp/mcp`

AIのリモートMCP接続設定へ登録し、AILPアカウントでログインして許可する。URLをブラウザで直接開く方式ではない。

- `ailp:read`: 割り当てたLPの参照。
- `ailp:write`: 解析・提案保存・従来draft生成。
- `ailp:manage`: 新しいクライアント/LP/Google/設定/確認後の公開・権限管理ツール。旧接続へ自動追加しない。既存接続は再認証して管理操作を許可する。
- アカウントのロールとLP割り当ては毎回DBで確認する。一般ユーザーは割り当てLPの参照が初期状態。
- 管理者が `edit`（解析・修正）、`google`（Google設定）、`publish`（公開・アーカイブ）、`settings`（LP設定）をLPごとに明示的に付与できる。委任された担当者も書き込み接続を許可できる。クライアント作成・ユーザー管理は管理者だけ。

## 操作

| 目的 | MCPツール |
| --- | --- |
| 自分と対象の確認 | `ailp_whoami`, `ailp_list_clients`, `ailp_list_lps`, `ailp_get_lp_context` |
| クライアント情報 | `ailp_create_client`, `ailp_get_client`, `ailp_update_client` |
| LP追加 | `ailp_add_lp`（sample / 同一クライアントのcopy / ZIP） |
| LP設定 | `ailp_update_lp`, `ailp_get_settings`, `ailp_set_measurement` |
| Google認証 | `ailp_google_connect`（本人が認証リンクを開いて同意）、`ailp_google_disconnect` |
| GA4/GTMの候補・作成 | `ailp_google_list_resources`, `ailp_google_create_resources` |
| 計測設定 | `ailp_google_prepare`, `ailp_google_get_plan` |
| GTM公開 | `ailp_prepare_google_publish` → 内容確認 → `ailp_confirm_change` |
| LPへのGTM設置 | `ailp_google_install`（新しいプレビューを作る。本番は未変更） |
| GA4取得 | `ailp_sync_ga4`（実データのみ。サービスアカウント閲覧権限が必要） |
| 根拠の収集 | `ailp_read_lp_source`（published / latest_draft）、`ailp_read_knowledge`, `ailp_get_lp_context`（GA4標準指標・イベント・同期状況） |
| チャットAIが提案を保存 | `ailp_save_proposal` |
| チャットAIがHTML/CSSを編集 | `ailp_save_lp_draft`（元のcommitを指定。手動修正で提案生成を挟む必要はない） |
| 従来workerで生成 | `ailp_start_proposal`, `ailp_create_draft`, `ailp_revise_draft` |
| 本番へ反映 | `ailp_prepare_publish` → preview/commit確認 → `ailp_confirm_change` |
| 状態・途中経過 | `ailp_get_job` |
| アクセス権 | `ailp_get_access`, `ailp_prepare_access_change` → 確認 → `ailp_confirm_change` |
| アーカイブ | `ailp_prepare_archive_lp` → 確認 → `ailp_confirm_change`。Git/公開ファイル/履歴は削除しない |

従来の画面を開くツールも互換性のため残してある。MCP運用で設定画面を経由する必要はない。

## 会話の例

「〇〇サロンを登録し、サンプルからLP1を作って。作成状況とプレビューを教えて」

「このクライアントのLP1をコピーして次のLPを追加して」

「このLPをGoogleにつないで。候補を見せて、選んだGA4・GTMでLINEとスクロール計測を設定して。公開内容を確認させて」

「実GA4と現在のHTML/CSS、ノウハウを読んで改善案を保存して。未計測の数値は作らないで」

「最新プレビューを元に、見出しとCTAの余白だけ直して。旧版は残してプレビューを教えて」

「このcommitのプレビューを本番へ反映したい。反映内容を見せて」

## 安定性と履歴

- 変更ごとにUUIDの `operation_id` を指定。同じ依頼の通信再試行は同じUUIDで実行し、別の依頼には別のUUIDを使う。DBトランザクションのreceiptで重複作成を防止する。
- LP番号はクライアントごとのカウンタで採番。LPをアーカイブしても番号を再利用しない。
- 長いGoogle設定、LP作成・修正・公開は `lp_jobs` へ投入し、`ailp_get_job` で途中経過を取得。待機・処理中を成功と説明しない。
- 元のdraft job/commitを照合して新しいGitブランチ・プレビュー・version履歴を保存。ソースの旧版を上書きしない。
- 本番反映では確認済みのdraft jobとcommitを固定。新しいdraftが作られた場合は再確認を要求する。
- 公開・権限変更の確認はユーザー単位、10分、1回限り。完了済みの同一operation_idの再試行は結果を返す。
- worker実行開始時にも権限を再確認。待機中にアクセスを取り消されたジョブを実行しない。
- 新クライアントの公開時は `ailp-public-lps.json` にLPフォルダだけを追加する。リポジトリの任意ディレクトリを一括公開しない。

## Google認証だけは本人が行う

MCPから本人用の認証リンクを返す。Googleの同意画面以外の設定はAIとの会話で実行する。Googleアカウント・GTMの利用規約への同意は本人が行う。GA4サービスアカウントの閲覧者登録も従来の案内を維持する。

- GoogleアクセストークンはMCPの入力/出力に含めない。AILP本人認証の専用経路で受け取り、ユーザーIDをAADにしたAES-GCMで暗号化し、service-onlyテーブルへ保存する。
- Googleアカウント、OAuth client ID、許可scope、AILPユーザー、期限切れ・使用済み認証要求を検証する。
- 暗号鍵は既存サービスキーから用途を分けて導出。サービスキー変更時は再認証が必要。鍵や暗号文をAIへ返さない。
- `GOOGLE_OAUTH_CLIENT_SECRET` をEdgeとworkerの秘密設定に用意し、Googleからrefresh tokenが返った場合に自動更新する。未設定・失効時は再認証を案内し、期限切れのままジョブを開始しない。Supabaseのログイン更新だけではGoogleトークンは更新されない。
- GTMタグは対象LPのhost/pathへ限定。既存イベントの競合・Googleコンパイルエラー・公開済みバージョンの変化で停止し、黙って既存設定を上書きしない。
- ID保存・GTM公開・LP設置・GA4へのイベント受信は別の状態。ID保存だけで「計測できた」とは説明しない。

## 配布・検証

マイグレーション `20261226130247_mcp_ui_parity.sql`、Edge `ailp-mcp`、VPS worker、Netlifyフロントを同じGit版から反映する。`scripts/sync-mcp-shared.mjs` でGoogle処理をUI/Edge/workerへ同期し、`--check` で差分を検出する。

主な検証:

- `node --test MCP/test/security.test.js`
- `MCP/test/parity-database.sql`（BEGIN/ROLLBACK。テストジョブはworkerから見えない）
- `node VPS/test-mcp-content.mjs`
- `node VPS/test-google-setup.mjs` / `node VPS/test-google-resources.mjs` / `node VPS/test-gtm-install.mjs`
- `node scripts/sync-mcp-shared.mjs --check`
- `npm run build`
- 公式SDKで実HTTPのOAuth/PKCE・権限分離を確認する。ChatGPT/Claudeの製品ごとの接続設定は別途本人の画面で確認する。
