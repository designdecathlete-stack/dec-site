import {SCOPES} from './google-measurement.js'
const base='https://dec-site.netlify.app/ailp-mcp'
export async function mount(root,{supabase}){
 const id=sessionStorage.getItem('ailp-google-mcp-request')
 const call=async body=>{const session=(await supabase.auth.getSession()).data.session;const r=await fetch(base+'/google-session',{method:'POST',headers:{authorization:'Bearer '+session?.access_token,'content-type':'application/json'},body:JSON.stringify({...body,request_id:id})});const value=await r.json();if(!r.ok)throw new Error(value.error_description||'Google接続に失敗しました。');return value}
 try{
  await call({action:'info'})
  if(sessionStorage.getItem('ailp-google-mcp-return')==='1'){
   sessionStorage.removeItem('ailp-google-mcp-return')
   const session=(await supabase.auth.getSession()).data.session
   const result=await call({action:'complete',provider_token:session?.provider_token,provider_refresh_token:session?.provider_refresh_token})
   root.textContent='Google接続が完了しました。AIとの会話へ戻り、GA4・GTMの設定を指示してください。接続期限：'+new Date(result.expires_at).toLocaleString('ja-JP')+(result.automatic_refresh?'（自動更新）':'。期限が切れたら再認証をご案内します。')
   sessionStorage.removeItem('ailp-google-mcp-request');return
  }
  root.innerHTML='<h1>MCPからGoogleを接続</h1><p>本人のGoogleアカウントで、GA4の参照・作成とGTMの編集・公開を許可します。認証情報はAIへ渡さず、サーバーで暗号化して保管します。認証後の設定はAIとの会話で進められます。</p><button class="primary">Googleと接続して許可する</button>'
  root.querySelector('button').onclick=async()=>{sessionStorage.setItem('ailp-google-mcp-return','1');const {error}=await supabase.auth.signInWithOAuth({provider:'google',options:{scopes:SCOPES.join(' '),redirectTo:location.origin+location.pathname,queryParams:{prompt:'consent',include_granted_scopes:'true',access_type:'offline'}}});if(error)root.textContent=error.message}
 }catch(error){root.textContent=error.message}
}
