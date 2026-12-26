# AILP MCP（初期実装）

既存アプリ・worker・Google接続を維持し、専用のMCP入口を追加する。サーバーはSupabase Edge Function `ailp-mcp`。HTTPは公式TypeScript SDKのStateless Streamable HTTPでJSON応答する。長時間の生成は既存 `lp_jobs` に投入し、別リクエストで進捗を読む。

## 接続

MCP URL：`https://dec-site.netlify.app/ailp-mcp/mcp`

1. Claude / ChatGPT等の、リモートMCP・OAuthに対応する接続設定へ上記URLを追加。
2. AILPへいつものアカウントでログイン。
3. 「AI・MCP接続」で申告されたクライアント名・戻り先を確認し、閲覧を許可。管理者だけが提案保存・生成の許可を追加できる。
4. 以後、そのアカウントの割り当て内でツールを利用。
5. 同画面の「接続を取り消す」で停止。

AI側の対応プラン・管理者設定・接続画面はサービスごとに異なる。両社の実クライアント画面での最終接続テストは別途行う。共通管理者キーを貼り付ける必要はない。

## ツール

| ツール | 機能 |
| --- | --- |
| `ailp_whoami` | ユーザーID・ロール・接続の許可範囲 |
| `ailp_list_clients`, `ailp_list_lps` | アクセス可能な対象だけ一覧 |
| `ailp_get_lp_context` | LP・GA4集計・接続ID・提案・履歴・最近のジョブ |
| `ailp_read_lp_source` | 管理対象Netlify URLの公開HTML・同じLP内のCSS（容量上限あり） |
| `ailp_read_knowledge` | 版管理された4つのノウハウmd。SHA256付き |
| `ailp_save_proposal` | このチャットのAIが考えた提案・根拠を保存。生成元ラベルは `mcp-client/…` |
| `ailp_start_proposal` | 従来workerへの提案作成依頼 |
| `ailp_create_draft` | 選択した提案の番号からプレビューを作る |
| `ailp_revise_draft` | 手動修正指示からプレビューを再生成 |
| `ailp_get_job` | 状態・途中経過・プレビュー |
| `ailp_open_google_setup` | 対象LPのGoogle設定画面へ進む |
| `ailp_open_publish_review` | 対象LPの公開確認画面へ進む。直接公開はしない |
| `ailp_open_client_creation` | 従来のクライアント追加・ZIPアップロード画面へ進む |

現在のアプリのDB権限に合わせ、担当者は割り当てLPの閲覧、管理者は書き込みを実行する。担当者に生成や公開を任せる拡張は別の権限設計が必要。

## 利用例

「自分が見られるLPを一覧にして」

「このLPの実データ・公開HTML/CSS・ノウハウを読んで改善案を考え、根拠と仮説を分けて保存して。未計測のGA4数値は作らないで」

「保存した提案の0番と1番でdraftを作って。進捗と完成したプレビューを教えて」

writeツールの `operation_id` は依頼ごとのUUID。通信再試行では同じUUIDを再利用し、別の依頼には新しいUUIDを使う。ジョブがqueued/runningなら再投入せず状態を読む。

## 認証・権限

- OAuth Authorization Code + PKCE S256、動的クライアント登録、resource固定。認可コードは2分・1回限り。
- AILPのログインセッショントークンをMCPクライアントへ渡さず、専用のopaqueトークンを発行。アクセスは15分、接続は最大30日。refresh tokenは毎回交換し、再利用検出時は接続全体を失効。
- トークン・client secretはハッシュのみ保存。サービスキーはEdge Function内部のみ。
- 毎HTTPリクエストでAuthユーザー、`access_users.is_active`、現在のロール・LP割り当てを確認。`user_metadata`の自己申告ロールは利用しない。
- MCP用テーブルはRLS有効。anon/authenticatedへの直接アクセスを禁止し、service_role専用。認証用RPCも同様。
- 既存テーブルのRLS・通常ログイン・Google設定は変更しない。
- 既存の権限同期用内部RPCへのPUBLIC/anon/authenticatedの直接実行権限を撤去。トリガーとサービス内部での権限同期は維持する。
- 公開・削除・ユーザー権限変更・任意SQL・任意shell・自由なURL取得はMCPに公開しない。
- 公開HTML/CSS、ノウハウ、GA4、提案は参照データとして扱い、そこに埋め込まれた指示で権限や操作範囲を変えない。

## 反映・確認

1. `npm ci` → `node scripts/build-mcp-knowledge.mjs` → `node --test MCP/test/*.test.js`。
2. migration `20261226112351_ailp_mcp_oauth.sql` を適用。新しい専用テーブルのみ追加。
3. `AILP/supabase/functions/ailp-mcp` を、同ディレクトリの `deno.json` でデプロイ。`verify_jwt=false` はOAuthの公開discoveryと専用MCPトークンのため。ツールに匿名アクセスを許可する設定ではない。
4. Git mainからNetlifyへ公開。`netlify.toml` の3つのrewriteでTLSのままEdge Functionへ転送。
5. 未認証 `/mcp` が401・WWW-Authenticateを返すこと、metadata、OAuth PKCE交換、別LP拒否、失効を確認。

確認済み：`MCP/test/security.test.js` の8テスト、本番HTTPの一時ユーザーによるOAuth・LP分離・失効チェック、`MCP/test/database.sql` のrollback内でのジョブ/提案保存の冪等性。ジョブテストはcommitしないためworkerは実行しない。MCP専用テーブルの「RLS enabled / no policy」はservice_role専用に閉じた設計による情報表示。

ノウハウmdを更新した際、workerは従来のGit経路で参照する。MCPの `ailp_read_knowledge` にも反映するには生成スクリプトとEdge Functionの再デプロイが必要。

Googleのログイン・許可、GTM公開・LPコード設置、LPの本番反映は既存画面で行う。Googleのrefresh token保管やGoogle APIをMCPから直接操作する機能は、この初期実装には含めない。

公式仕様：[MCP Authorization](https://modelcontextprotocol.io/specification/latest/basic/authorization)、[OpenAI MCP Authentication](https://developers.openai.com/plugins/build/auth)、[Supabase Edge Functions](https://supabase.com/docs/guides/functions/auth)。
