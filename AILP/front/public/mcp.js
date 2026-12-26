const ENDPOINT='/ailp-mcp'
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
function consentForm(request, busy, checked, user, target) {
 const write = request.scopes.includes('ailp:write')
 const manage = write && request.scopes.includes('ailp:manage')
 const disabled = busy ? 'disabled' : ''
 return `<section class="panel section-card">
   <h2>このAIとの接続を許可しますか？</h2>
   <p>接続元の申告名　<strong>${escape(request.client_name)}</strong><br>
   アクセスユーザー　<strong>${escape([user.user_metadata?.full_name || user.user_metadata?.name, user.email || user.id].filter(Boolean).join(' ／ '))}</strong><br>
   戻り先　<code>${escape(request.redirect_origin)}</code></p>
   <p>ご自身で開始した接続か、申告名と戻り先の両方を確認してください。</p>
   <label style="display:block">接続対象のクライアント
     <select data-target style="display:block;width:100%;margin-top:8px" ${disabled}>
       <option value="">選択してください</option>
       ${(request.targets||[]).map(c=>`<option value="${escape(c.id)}" ${target===c.id?'selected':''}>${escape(c.name)}</option>`).join('')}
       ${request.allow_all?`<option value="all" ${target==='all'?'selected':''}>全クライアント（新規作成・全体管理を含む）</option>`:''}
     </select>
   </label>
   <p>個別接続では全体管理やGoogleリソースの設定はできません。</p>
   <p><strong>閲覧</strong>　担当するLPの内容、GA4集計、HTML/CSS、改善提案、履歴をAIが取得できます。</p>
   ${write ? `<label>
     <input type="checkbox" data-mcp-write ${request.can_operate ? (checked ? 'checked ' : '') + disabled : 'disabled'}>
     <span>${request.can_operate
       ? '割り当てられた操作' + (manage ? '・管理' : '') + '権限も許可する'
       : '操作権限は管理者による割り当てが必要です。'}
     ${request.can_operate ? '<br>作成・解析・設定・確認後の公開' + (manage ? '、クライアント管理' : '') + 'など。生成コストが発生する場合があります。' : ''}</span>
   </label>` : ''}
   <p>公開・アーカイブ・アクセス権変更には別途確認が必要です。Google連携には本人認証が必要です。完全削除とデモ機能は対象外です。</p>
   <p>有効期間は30日間です。管理画面の「AI・MCP接続」からいつでも取り消せます。</p>
   <div class="ga4-actions">
    <button class="primary" data-mcp="approve" ${busy||!target?"disabled":""}>${checked ? '選択した権限で許可' : '閲覧のみ許可'}</button>
    <button class="secondary" data-mcp="deny" ${disabled}>許可しない</button>
   </div>
 </section>`
}

export async function mount(root,{supabase,requestId=null,user}){
 let writeSelected = null, target = ''
 let pending=null,connections=[],busy=false,message='',error=''
 const api=async(path,body)=>{
  const session=(await supabase.auth.getSession()).data.session
  if(!session || (user && session.user.id !== user.id))throw new Error('AILPにログインし直してください。')
  const response=await fetch(ENDPOINT+path,{method:body===undefined?'GET':'POST',headers:{'content-type':'application/json','authorization':'Bearer '+session.access_token},...(body===undefined?{}:{body:JSON.stringify(body)})})
  const result=await response.json();if(!response.ok)throw new Error(result.error_description||'接続を確認できませんでした。');return result
 }
 const render=()=>{
  const status=`${message?'<p role="status">'+escape(message)+'</p>':''}${error?'<p role="alert">'+escape(error)+'</p>':''}`
  root.innerHTML=requestId!==null
   ?`${pending ? consentForm(pending,busy,writeSelected ?? (pending.can_operate && pending.scopes.includes('ailp:write')),user,target) : ""}${status}`
   :`<h1>AI・MCP接続</h1><section class="panel section-card"><div class="heading-row"><h2>接続済みのAI</h2><button class="secondary" data-mcp="refresh" ${busy?'disabled':''}>更新</button></div>${connections.length?connections.map(connection=>`<div class="alert-row"><div><h3>${escape(connection.client_name)}</h3><p>対象　${escape(connection.target_name || connection.target_client_id || 'アカウントの全対象')}</p><p>${connection.scopes.includes('ailp:manage')?'閲覧・操作・管理':connection.scopes.includes('ailp:write')?'閲覧・割り当てられた操作':'閲覧のみ'} / 期限 ${escape(new Date(connection.expires_at).toLocaleString('ja-JP'))}</p></div><button class="secondary" data-mcp="disconnect" data-id="${escape(connection.id)}" ${busy?'disabled':''}>接続を取り消す</button></div>`).join(''):'<p>有効な接続はありません。</p>'}</section>${status}`
  const select = root.querySelector('[data-target]')
  if(select) select.onchange=()=>{
   target=select.value
   root.querySelector('[data-mcp="approve"]').disabled=!target||busy
  }
  const checkbox = root.querySelector('[data-mcp-write]')
  if (checkbox) checkbox.onchange = () => {
   writeSelected = checkbox.checked
   root.querySelector('[data-mcp="approve"]').textContent = checkbox.checked ? '選択した権限で許可' : '閲覧のみ許可'
  }
  root.querySelectorAll('[data-mcp]').forEach(button=>button.onclick=()=>action(button.dataset.mcp,button.dataset.id))
 }
 async function load(){connections=(await api('/connections',{})).connections}
 async function action(kind,id){
  if(busy)return
  const allowWrite=Boolean(root.querySelector('[data-mcp-write]')?.checked)
  busy=true;message='処理中…';error='';render()
  try{
   if(kind==='refresh'){await load();message='接続状態を更新しました。'}
   if(kind==='disconnect'){await api('/disconnect',{grant_id:id});await load();message='接続を取り消しました。AIからのアクセスは停止されます。'}
   if(kind==='approve'||kind==='deny'){
    const result=await api('/consent',{request_id:requestId,target_client_id:target,approve:kind==='approve',allow_write:kind==='approve' && allowWrite})
    sessionStorage.removeItem('ailp-mcp-request');pending=null;location.replace(result.redirect_url);return
   }
  }catch(e){error=e.message;message=''}finally{busy=false;render()}
 }
 render()
 try{if(requestId!==null)pending=await api('/consent?request_id='+encodeURIComponent(requestId));else await load()}
 catch(e){error=e.message}
 render()
}
