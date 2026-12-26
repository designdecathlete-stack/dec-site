async function availableClients(db,identity){
 let query=db.from('clients').select('id,name').order('name')
 if(identity.role!=='admin'){
  if(!identity.lpIds.length)return []
  const rows=await check(db.from('lp_projects').select('client_id').in('id',identity.lpIds))
  const ids=[...new Set(rows.map(row=>row.client_id).filter(Boolean))]
  if(!ids.length)return []
  query=query.in('id',ids)
 }
 return check(query)
}
import {APP,BASE,RESOURCE,SCOPES,UUID,HttpError,check,digest,randomToken,validRedirect,requireResource,appIdentity,requireAdmin} from './core.js'
import {timingSafeEqual} from 'node:crypto'
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json','cache-control':'no-store'}})
const authMetadata={issuer:BASE,authorization_endpoint:BASE+'/authorize',token_endpoint:BASE+'/token',registration_endpoint:BASE+'/register',revocation_endpoint:BASE+'/revoke',response_types_supported:['code'],grant_types_supported:['authorization_code','refresh_token'],code_challenge_methods_supported:['S256'],token_endpoint_auth_methods_supported:['none','client_secret_post','client_secret_basic'],scopes_supported:SCOPES,authorization_response_iss_parameter_supported:true}
export function metadata(path){
 if(path==='/oauth-metadata'||path==='/.well-known/oauth-authorization-server')return json(authMetadata)
 if(path==='/resource-metadata'||path==='/.well-known/oauth-protected-resource')return json({resource:RESOURCE,authorization_servers:[BASE],scopes_supported:SCOPES,resource_name:'AILP LP Management'})
}
async function clientFor(db,id){if(!UUID.test(id||''))throw new HttpError(400,'Unknown OAuth client','invalid_client');const c=await check(db.from('mcp_clients').select('*').eq('id',id).maybeSingle());if(!c)throw new HttpError(400,'Unknown OAuth client','invalid_client');return c}
async function authenticateClient(db,req,p){
 let id=p.client_id,secret=p.client_secret
 const basic=req.headers.get('authorization')?.match(/^Basic (.+)$/i)
 if(basic){try{const value=atob(basic[1]);const colon=value.indexOf(':');id=decodeURIComponent(value.slice(0,colon));secret=decodeURIComponent(value.slice(colon+1))}catch{throw new HttpError(401,'Invalid client authentication','invalid_client')}}
 const c=await clientFor(db,id)
 const method=c.metadata.token_endpoint_auth_method
 if(method==='none'){if(basic||secret)throw new HttpError(401,'Public client authentication is invalid','invalid_client')}
 else {
  const expected=new TextEncoder().encode(c.secret_hash||''),actual=new TextEncoder().encode(await digest(secret||''))
  if(method==='client_secret_basic'&&!basic||method==='client_secret_post'&&basic||!secret||expected.length!==actual.length||!timingSafeEqual(expected,actual))throw new HttpError(401,'Invalid client credentials','invalid_client')
 }
 return c
}
export async function oauthRoute(db,req,path,body=''){
 const url=new URL(req.url)
 if(path==='/register'&&req.method==='POST'){
  let p;try{p=JSON.parse(body)}catch{throw new HttpError(400,'Invalid registration JSON','invalid_client_metadata')}
  const method=p.token_endpoint_auth_method||'client_secret_post'
  if(!['none','client_secret_post','client_secret_basic'].includes(method)||!Array.isArray(p.redirect_uris)||!p.redirect_uris.length||p.redirect_uris.length>8||!p.redirect_uris.every(x=>typeof x==='string'&&validRedirect(x)))throw new HttpError(400,'Valid redirect URIs and authentication method are required','invalid_client_metadata')
  const name=String(p.client_name||'MCP client').slice(0,100),secret=method==='none'?null:randomToken(),id=crypto.randomUUID()
  const info={client_name:name,redirect_uris:p.redirect_uris,token_endpoint_auth_method:method,grant_types:['authorization_code','refresh_token'],response_types:['code'],scope:SCOPES.join(' ')}
  await check(db.from('mcp_clients').insert({id,metadata:info,secret_hash:secret?await digest(secret):null}))
  return json({...info,client_id:id,client_id_issued_at:Math.floor(Date.now()/1000),...(secret?{client_secret:secret,client_secret_expires_at:0}:{})},201)
 }
 if(path==='/authorize'&&req.method==='GET'){
  const p=Object.fromEntries(url.searchParams),c=await clientFor(db,p.client_id)
  if(!c.metadata.redirect_uris.includes(p.redirect_uri))throw new HttpError(400,'Unregistered redirect URI')
  requireResource(p.resource)
  const scopes=[...new Set((p.scope||'ailp:read').split(' ').filter(Boolean))]
  if(p.response_type!=='code'||p.code_challenge_method!=='S256'||!/^[A-Za-z0-9_-]{43}$/.test(p.code_challenge||'')||scopes.some(s=>!SCOPES.includes(s))||!scopes.includes('ailp:read')||(p.state||'').length>2048)throw new HttpError(400,'Invalid authorization request')
  const record=await check(db.from('mcp_requests').insert({client_id:c.id,redirect_uri:p.redirect_uri,resource:RESOURCE,challenge:p.code_challenge,scopes,state:p.state||null}).select('id').single())
  const target=new URL(APP);target.searchParams.set('mcp_request',record.id);target.hash='mcp-connections'
  return Response.redirect(target.href,302)
 }
 if(path==='/token'&&req.method==='POST'){
  const p=Object.fromEntries(new URLSearchParams(body)),c=await authenticateClient(db,req,p)
  if(p.resource)requireResource(p.resource)
  const access=randomToken('ailp_mcp_'),refresh=randomToken('ailp_refresh_')
  let r
  if(p.grant_type==='authorization_code'){
   requireResource(p.resource)
   if(!/^[A-Za-z0-9._~-]{43,128}$/.test(p.code_verifier||'')||!p.code||!p.redirect_uri)throw new HttpError(400,'Invalid authorization code request','invalid_grant')
   r=await check(db.rpc('mcp_exchange_code',{p_hash:await digest(p.code),p_client:c.id,p_redirect:p.redirect_uri,p_challenge:await digest(p.code_verifier),p_resource:RESOURCE,p_access:await digest(access),p_refresh:await digest(refresh)}))
  }else if(p.grant_type==='refresh_token'){
   if(!p.refresh_token)throw new HttpError(400,'Refresh token required','invalid_grant')
   r=await check(db.rpc('mcp_rotate_refresh',{p_hash:await digest(p.refresh_token),p_client:c.id,p_access:await digest(access),p_refresh:await digest(refresh)}))
  }else throw new HttpError(400,'Unsupported grant type','unsupported_grant_type')
  if(r.error)throw new HttpError(400,'Authorization expired or already used',r.error)
  return json({access_token:access,refresh_token:refresh,token_type:'Bearer',expires_in:900,scope:r.scopes.join(' ')})
 }
 if(path==='/revoke'&&req.method==='POST'){
  const p=Object.fromEntries(new URLSearchParams(body)),c=await authenticateClient(db,req,p)
  const token=await check(db.from('mcp_tokens').select('grant_id').eq('hash',await digest(p.token||'')).maybeSingle())
  if(token)await check(db.from('mcp_grants').update({revoked_at:new Date().toISOString()}).eq('id',token.grant_id).eq('client_id',c.id))
  return json({})
 }
 if(path==='/consent'&&req.method==='GET'){
  const id=url.searchParams.get('request_id');if(!UUID.test(id||''))throw new HttpError(400,'Invalid request ID')
  const r=await check(db.from('mcp_requests').select('client_id,redirect_uri,scopes,expires_at,decided_at').eq('id',id).maybeSingle())
  if(!r||r.decided_at||Date.parse(r.expires_at)<=Date.now())throw new HttpError(400,'接続要求の期限が切れています。AI側から接続をやり直してください。')
  const c=await clientFor(db,r.client_id)
  const identity=await appIdentity(db,req)
  return json({targets:await availableClients(db,identity),allow_all:identity.role==='admin',client_name:c.metadata.client_name,redirect_origin:new URL(r.redirect_uri).origin,scopes:r.scopes,can_operate:identity.role==='admin'||Object.values(identity.permissions||{}).some(p=>p.length)})
 }
 if(['/consent','/connections','/disconnect'].includes(path)&&req.method==='POST'){
  const identity=await appIdentity(db,req)
  let p;try{p=JSON.parse(body||'{}')}catch{throw new HttpError(400,'Invalid JSON')}
  if(path==='/connections'){
   const rows=await check(db.from('mcp_grants').select('id,target_client_id,clients(name),scopes,created_at,expires_at,mcp_clients(metadata)').eq('user_id',identity.userId).is('revoked_at',null).gt('expires_at',new Date().toISOString()).order('created_at',{ascending:false}).limit(100))
   return json({connections:rows.map(r=>({id:r.id,target_client_id:r.target_client_id,target_name:r.clients?.name,scopes:r.scopes,created_at:r.created_at,expires_at:r.expires_at,client_name:r.mcp_clients?.metadata?.client_name||'MCP client'}))})
  }
  if(path==='/disconnect'){
   if(!UUID.test(p.grant_id||''))throw new HttpError(400,'Invalid connection ID')
   await check(db.from('mcp_grants').update({revoked_at:new Date().toISOString()}).eq('id',p.grant_id).eq('user_id',identity.userId));return json({ok:true})
  }
  if(!UUID.test(p.request_id||''))throw new HttpError(400,'Invalid authorization request')
  const r=await check(db.from('mcp_requests').select('*').eq('id',p.request_id).maybeSingle())
  if(!r||r.decided_at||Date.parse(r.expires_at)<=Date.now())throw new HttpError(400,'Authorization request expired')
  let redirect=new URL(r.redirect_uri)
  if(p.approve!==true){
   const changed=await check(db.from('mcp_requests').update({decided_at:new Date().toISOString()}).eq('id',p.request_id).is('decided_at',null).select('id'))
   if(!changed.length)throw new HttpError(400,'Authorization request already used')
   redirect.searchParams.set('error','access_denied')
  }else{
   const target=p.target_client_id
   if(target==='all' ? identity.role!=='admin' : !UUID.test(target)||!(await availableClients(db,identity)).some(c=>c.id===target))
    throw new HttpError(403,'接続対象のクライアントを選び直してください。')
   const scopes=['ailp:read'];if(p.allow_write===true){if(identity.role!=='admin'&&!Object.values(identity.permissions||{}).some(p=>p.length))throw new HttpError(403,'No delegated operation permissions');if(!r.scopes.includes('ailp:write'))throw new HttpError(400,'Write permission was not requested');scopes.push('ailp:write');if(r.scopes.includes('ailp:manage'))scopes.push('ailp:manage')}
   const code=randomToken('ailp_code_')
   const complete=await check(db.rpc('mcp_complete_scoped_consent',{p_target:target==='all'?null:target,p_request:r.id,p_user:identity.userId,p_scopes:scopes,p_code_hash:await digest(code)}))
   if(complete.error)throw new HttpError(400,'Authorization request already used')
   redirect.searchParams.set('code',code)
  }
  if(r.state)redirect.searchParams.set('state',r.state)
  redirect.searchParams.set('iss',BASE)
  return json({redirect_url:redirect.href})
 }
 return null
}
