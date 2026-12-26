import {APP,HttpError,check,appIdentity} from './core.js'
export const GOOGLE_CLIENT_ID='708825295648-qvdog0p6vuc5mo3dnj638uv102n8js6m.apps.googleusercontent.com'
export const googleScopes=['analytics.readonly','analytics.edit','tagmanager.edit.containers','tagmanager.edit.containerversions','tagmanager.publish'].map(s=>'https://www.googleapis.com/auth/'+s)
const env=k=>globalThis.Deno?.env.get(k)||globalThis.process?.env[k]||''
const b64=bytes=>btoa(String.fromCharCode(...bytes))
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
async function vaultKey(){const secret=env('SUPABASE_SERVICE_ROLE_KEY');if(!secret)throw new Error('Credential storage unavailable');return crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',new TextEncoder().encode('ailp/google/v1/'+secret)),{name:'AES-GCM'},false,['encrypt','decrypt'])}
export async function sealGoogle(user,value){const iv=crypto.getRandomValues(new Uint8Array(12));const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:new TextEncoder().encode(user)},await vaultKey(),new TextEncoder().encode(JSON.stringify(value)));return b64(iv)+'.'+b64(new Uint8Array(cipher))}
export async function openGoogle(user,value){const [iv,cipher]=value.split('.');return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(iv),additionalData:new TextEncoder().encode(user)},await vaultKey(),bytes(cipher))))}
export async function googleToken(db,user){
 const c=await check(db.from('mcp_google_connections').select('*').eq('user_id',user).maybeSingle())
 if(!c)throw new HttpError(409,'Google authorization required. Use ailp_google_connect.','google_authorization_required')
 if(Date.parse(c.expires_at)>Date.now()+60000)return (await openGoogle(user,c.encrypted_token)).access_token
 // Google refresh tokens require the confidential OAuth client secret, kept only on the server.
 const old=await openGoogle(user,c.encrypted_token),secret=env('GOOGLE_OAUTH_CLIENT_SECRET')
 if(!old.refresh_token||!secret)throw new HttpError(409,'Google authorization expired. Use ailp_google_connect; no job was started.','google_authorization_required')
 const r=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({client_id:GOOGLE_CLIENT_ID,client_secret:secret,refresh_token:old.refresh_token,grant_type:'refresh_token'}),signal:AbortSignal.timeout(15000)})
 if(!r.ok)throw new HttpError(409,'Google authorization must be renewed. Use ailp_google_connect.','google_authorization_required')
 const next=await r.json();await check(db.from('mcp_google_connections').update({encrypted_token:await sealGoogle(user,{...old,access_token:next.access_token}),expires_at:new Date(Date.now()+next.expires_in*1000).toISOString(),updated_at:new Date().toISOString()}).eq('user_id',user));return next.access_token
}
export async function googleSessionRoute(db,req,path,body){
 if(path!=='/google-session')return null
 if(req.method!=='POST'||req.headers.get('origin')!==new URL(APP).origin)throw new HttpError(403,'Complete Google consent in AILP')
 const identity=await appIdentity(db,req);let input;try{input=JSON.parse(body)}catch{throw new HttpError(400,'Invalid request')}
 const request=await check(db.from('mcp_google_requests').select('*').eq('id',input.request_id).eq('user_id',identity.userId).maybeSingle())
 if(!request||request.used_at||Date.parse(request.expires_at)<=Date.now())throw new HttpError(400,'Google connection request expired')
 if(!await check(db.rpc('mcp_has_permission',{p_user:identity.userId,p_lp:request.lp_id,p_permission:'google'})))throw new HttpError(403,'Google setup is not permitted for this LP')
 if(input.action==='info')return Response.json({lp_id:request.lp_id,scopes:googleScopes,expires_at:request.expires_at})
 if(input.action!=='complete'||typeof input.provider_token!=='string'||input.provider_token.length>4096)throw new HttpError(400,'Complete Google authentication first')
 const response=await fetch('https://oauth2.googleapis.com/tokeninfo?access_token='+encodeURIComponent(input.provider_token),{signal:AbortSignal.timeout(15000)})
 if(!response.ok)throw new HttpError(400,'Google authorization is invalid')
 const token=await response.json(),scopes=(token.scope||'').split(' ')
 const {data}=await db.auth.admin.getUserById(identity.userId)
 if(token.aud!==GOOGLE_CLIENT_ID||!token.email||token.email.toLowerCase()!==data.user?.email?.toLowerCase()||!googleScopes.every(s=>scopes.includes(s)))throw new HttpError(403,'Google account or required permissions do not match. Reconnect with the same AILP Google account.')
 // Atomic consumption prevents a replay from overwriting a newer connection.
 const claimed=await check(db.from('mcp_google_requests').update({used_at:new Date().toISOString()}).eq('id',request.id).is('used_at',null).select('id'))
 if(!claimed.length)throw new HttpError(409,'Connection request was already used')
 const expires_at=new Date(Date.now()+Number(token.expires_in)*1000).toISOString()
 await check(db.from('mcp_google_connections').upsert({user_id:identity.userId,encrypted_token:await sealGoogle(identity.userId,{access_token:input.provider_token,refresh_token:input.provider_refresh_token||null}),expires_at,scopes,updated_at:new Date().toISOString()}))
 return Response.json({connected:true,lp_id:request.lp_id,expires_at,automatic_refresh:!!(input.provider_refresh_token&&env('GOOGLE_OAUTH_CLIENT_SECRET')),next:'Return to your AI conversation. No measurement settings were changed by authentication.'})
}
