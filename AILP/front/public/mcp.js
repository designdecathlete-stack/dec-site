const ENDPOINT='/ailp-mcp'
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export async function mount(root,{supabase,isAdmin}){
 const requestId=sessionStorage.getItem('ailp-mcp-request')||''
 let pending=null,connections=[],busy=false,message='',error=''
 const api=async(path,body)=>{
  const session=(await supabase.auth.getSession()).data.session
  if(!session)throw new Error('AILPにログインし直してください。')
  const response=await fetch(ENDPOINT+path,{method:body===undefined?'GET':'POST',headers:{'content-type':'application/json','authorization':'Bearer '+session.access_token},...(body===undefined?{}:{body:JSON.stringify(body)})})
  const result=await response.json();if(!response.ok)throw new Error(result.error_description||'接続を確認できませんでした。');return result
 }
 const render=()=>{
  root.innerHTML=`<h1>AI・MCP接続</h1><p class="page-sub">Claude・ChatGPTなどから、AILPのアカウント権限で操作します。Googleの認証情報や管理者キーは共有しません。</p>${requestId?'<button class="secondary" data-mcp="clear-request">接続要求を閉じる</button>':''}<section class="panel section-card"><h2>MCP接続URL</h2><div style="display:flex;gap:8px"><input readonly aria-label="MCP接続URL" style="flex:1;min-width:0" value="https://dec-site.netlify.app/ailp-mcp/mcp"><button class="secondary" data-mcp="copy">コピー</button></div><p>AI側のMCP／カスタムコネクタ追加で、このURLを登録してください。対応するプラン・接続画面はAI側で異なります。接続時に、このAILP画面で許可します。</p></section>
  ${pending?`<section class="panel section-card"><h2>このAIとの接続を許可しますか？</h2><p>接続元の申告名：<strong>${escape(pending.client_name)}</strong></p><p>戻り先：<code>${escape(pending.redirect_origin)}</code></p><p>申告名だけで接続元を判断せず、いま自分で追加した接続であることを確認してください。</p><ul><li>閲覧：アクセス権のあるLP、GA4集計、HTML/CSS、改善提案、履歴をAIが取得します。</li><li>閲覧権限はクライアント・LPの割り当てに従います。権限のないLPは取得できません。</li></ul>${pending.scopes.includes('ailp:write')?`<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-mcp-write ${pending.can_operate?'':'disabled'} style="width:auto">${pending.can_operate?'割り当てられた操作権限も許可する（作成・解析・設定・確認後の公開など。生成コストが発生する場合があります）':'操作権限を使うには管理者によるLP権限の割り当てが必要です'}</label>`:''}<p>公開・アーカイブ・アクセス権変更は、MCPで変更内容を確認してから実行できます。Googleは本人が認証した後、MCPから設定します。完全削除とデモ機能は対象外です。接続は30日で失効し、下からいつでも取り消せます。</p><div class="ga4-actions"><button class="primary" data-mcp="approve" ${busy?'disabled':''}>接続を許可</button><button class="secondary" data-mcp="deny" ${busy?'disabled':''}>許可しない</button></div></section>`:''}
  <section class="panel section-card"><div class="heading-row"><h2>接続済みのAI</h2><button class="secondary" data-mcp="refresh" ${busy?'disabled':''}>更新</button></div>${connections.length?connections.map(connection=>`<div class="alert-row"><div><h3>${escape(connection.client_name)}</h3><p>${connection.scopes.includes('ailp:write')?'閲覧・割り当てられた操作':'閲覧のみ'} / 期限 ${escape(new Date(connection.expires_at).toLocaleString('ja-JP'))}</p></div><button class="secondary" data-mcp="disconnect" data-id="${escape(connection.id)}" ${busy?'disabled':''}>接続を取り消す</button></div>`).join(''):'<p>有効な接続はありません。</p>'}</section>${message?`<p role="status">${escape(message)}</p>`:''}${error?`<p class="ga4-empty" role="alert">${escape(error)}</p>`:''}`
  root.querySelectorAll('[data-mcp]').forEach(button=>button.onclick=()=>action(button.dataset.mcp,button.dataset.id))
 }
 async function load(){connections=(await api('/connections',{})).connections}
 async function action(kind,id){
  if(busy)return
  const allowWrite=Boolean(root.querySelector('[data-mcp-write]')?.checked)
  busy=true;message='処理中…';error='';render()
  try{
   if(kind==='clear-request'){sessionStorage.removeItem('ailp-mcp-request');pending=null;message='接続要求を閉じました。AI側から接続をやり直せます。'}
   if(kind==='copy'){await navigator.clipboard.writeText('https://dec-site.netlify.app/ailp-mcp/mcp');message='コピーしました。'}
   if(kind==='refresh'){await load();message='接続状態を更新しました。'}
   if(kind==='disconnect'){await api('/disconnect',{grant_id:id});await load();message='接続を取り消しました。AIからのアクセスは停止されます。'}
   if(kind==='approve'||kind==='deny'){
    const result=await api('/consent',{request_id:requestId,approve:kind==='approve',allow_write:allowWrite})
    sessionStorage.removeItem('ailp-mcp-request');pending=null;location.assign(result.redirect_url);return
   }
  }catch(e){error=e.message;message=''}finally{busy=false;render()}
 }
 render()
 try{if(requestId)pending=await api('/consent?request_id='+encodeURIComponent(requestId));await load()}
 catch(e){error=e.message}
 render()
}
