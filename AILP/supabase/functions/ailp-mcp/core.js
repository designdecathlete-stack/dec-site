export const APP='https://dec-site.netlify.app/ailp-management/'
export const BASE='https://dec-site.netlify.app/ailp-mcp'
export const RESOURCE=BASE+'/mcp'
export const SCOPES=['ailp:read','ailp:write','ailp:manage']
export const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
export class HttpError extends Error{constructor(status,message,code='invalid_request'){super(message);this.status=status;this.code=code}}
export const check=async query=>{const r=await query;if(r.error)throw new Error('Database operation failed');return r.data}
export function randomToken(prefix=''){const bytes=crypto.getRandomValues(new Uint8Array(32));return prefix+base64url(bytes)}
export function base64url(bytes){return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')}
export async function digest(value){return base64url(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))))}
export function validRedirect(value){
 try{const u=new URL(value);return value.length<2048&&!u.hash&&!u.username&&!u.password&&(u.protocol==='https:'||u.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(u.hostname))}catch{return false}
}
export function requireResource(value){if(value!==RESOURCE)throw new HttpError(400,'MCP resource does not match','invalid_target')}
export function requireScope(identity,scope){if(!identity.scopes?.includes(scope))throw new HttpError(403,'Required scope: '+scope,'insufficient_scope')}
export function requireAdmin(identity){if(identity.role!=='admin')throw new HttpError(403,'This operation requires an AILP administrator','access_denied')}
export function requireOperator(identity){if(identity.role!=='admin'&&!Object.values(identity.permissions||{}).some(p=>p.length))throw new HttpError(403,'No delegated operation permissions','access_denied')}
export function requireLp(identity,id){if(!UUID.test(id)||(identity.targetClientId||identity.role!=='admin')&&!identity.lpIds.includes(id))throw new HttpError(403,'LP access is not permitted','access_denied')}
export async function identityForUser(db,user){
 if(!user?.id||!user.email)throw new HttpError(401,'Sign in to AILP','invalid_token')
 const access=await check(db.from('access_users').select('id,role,is_active').eq('email',user.email.toLowerCase()).maybeSingle())
 if(!access?.is_active||!['admin','lp_dashboard'].includes(access.role))throw new HttpError(403,'AILP account is not enabled','access_denied')
 const memberships=access.role==='admin'?[]:await check(db.from('access_user_lp_projects').select('lp_project_id').eq('access_user_id',access.id))
 const permissions=access.role==='admin'?[]:await check(db.from('mcp_lp_permissions').select('lp_id,permissions').eq('access_user_id',access.id))
 return {userId:user.id,role:access.role,lpIds:memberships.map(row=>row.lp_project_id),permissions:Object.fromEntries(permissions.filter(p=>memberships.some(m=>m.lp_project_id===p.lp_id)).map(p=>[p.lp_id,p.permissions]))}
}
export async function appIdentity(db,req){
 const token=req.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1]
 if(!token)throw new HttpError(401,'AILP login required','invalid_token')
 const {data,error}=await db.auth.getUser(token)
 if(error)throw new HttpError(401,'AILP login expired','invalid_token')
 return identityForUser(db,data.user)
}
export async function mcpIdentity(db,req){
 const token=req.headers.get('authorization')?.match(/^Bearer (ailp_mcp_[A-Za-z0-9_-]+)$/i)?.[1]
 if(!token)throw new HttpError(401,'MCP authorization required','invalid_token')
 const record=await check(db.from('mcp_tokens').select('grant_id,expires_at,mcp_grants!inner(id,user_id,client_id,target_client_id,scopes,revoked_at,expires_at)').eq('hash',await digest(token)).eq('kind','access').maybeSingle())
 const grant=record?.mcp_grants
 if(!grant||grant.revoked_at||Date.parse(record.expires_at)<=Date.now()||Date.parse(grant.expires_at)<=Date.now())throw new HttpError(401,'MCP access expired or revoked','invalid_token')
 const {data,error}=await db.auth.admin.getUserById(grant.user_id)
 if(error)throw new HttpError(401,'AILP account unavailable','invalid_token')
 const identity=await identityForUser(db,data.user)
 if(grant.target_client_id){
  const rows=await check(db.from('lp_projects').select('id').eq('client_id',grant.target_client_id))
  const ids=rows.map(r=>r.id).filter(id=>identity.role==='admin'||identity.lpIds.includes(id))
  if(identity.role!=='admin'&&!ids.length)throw new HttpError(403,'Client access revoked')
  identity.lpIds=ids
  identity.permissions=Object.fromEntries(Object.entries(identity.permissions).filter(([id])=>ids.includes(id)))
  identity.targetClientId=grant.target_client_id
 }
 return {...identity,grantId:grant.id,clientId:grant.client_id,scopes:grant.scopes}
}
export function appLink(lpId,page='detail'){
 const url=new URL(APP);url.searchParams.set('mcp_lp',lpId);url.hash=page;return url.href
}
export async function limitedBody(req,max=32768){
 const reader=req.body?.getReader();if(!reader)return ''
 let length=0;const parts=[]
 try{while(true){const {value,done}=await reader.read();if(done)break;length+=value.length;if(length>max){await reader.cancel();throw new HttpError(413,'Request is too large')}parts.push(value)}}finally{reader.releaseLock()}
 const bytes=new Uint8Array(length);let offset=0;for(const part of parts){bytes.set(part,offset);offset+=part.length}return new TextDecoder().decode(bytes)
}
