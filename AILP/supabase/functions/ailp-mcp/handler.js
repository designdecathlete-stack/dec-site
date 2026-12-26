import {WebStandardStreamableHTTPServerTransport} from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js'
import {BASE,APP,HttpError,check,digest,limitedBody,mcpIdentity,requireScope} from './core.js'
import {metadata,oauthRoute} from './oauth.js'
import {createMcpServer} from './tools.js'
import {googleSessionRoute} from './google-session.js'
const management=new Set(['/consent','/connections','/disconnect'])
export function createHandler(db){return async req=>{
 const origin=req.headers.get('origin'),url=new URL(req.url)
 const marker='/ailp-mcp',index=url.pathname.indexOf(marker)
 const path=index<0?url.pathname:url.pathname.slice(index+marker.length)||'/'
 const headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'authorization,content-type,mcp-protocol-version,mcp-session-id,accept','access-control-expose-headers':'www-authenticate,mcp-session-id','cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer'}
 const decorate=response=>{const h=new Headers(response.headers);for(const [key,value]of Object.entries(headers))h.set(key,value);return new Response(response.body,{status:response.status,headers:h})}
 try{
  if(req.method==='OPTIONS')return decorate(new Response(null,{status:204}))
  const info=metadata(path);if(info&&req.method==='GET')return decorate(info)
  if(path==='/health'&&req.method==='GET')return decorate(Response.json({ok:true,service:'ailp-mcp',version:'2.0.0'}))
  if(management.has(path)&&origin&&origin!==new URL(APP).origin)throw new HttpError(403,'Use the AILP app to authorize this connection')
  if(!['GET','POST','DELETE'].includes(req.method))throw new HttpError(405,'Method not allowed')
  if(path==='/register'&&!await check(db.rpc('mcp_rate_limit',{p_key:'register:global',p_max:300})))throw new HttpError(429,'Registration rate limit reached','temporarily_unavailable')
  const ip=req.headers.get('x-real-ip')||req.headers.get('x-forwarded-for')?.split(',')[0]||'unknown'
  const bucket=path==='/mcp'?'mcp':path
  const allowed=await check(db.rpc('mcp_rate_limit',{p_key:bucket+':'+await digest(ip),p_max:path==='/register'?30:600}))
  if(!allowed)throw new HttpError(429,'Too many requests','temporarily_unavailable')
  const body=req.method==='POST'?await limitedBody(req,path==='/mcp'?4500000:32768):''
  const googleResponse=await googleSessionRoute(db,req,path,body);if(googleResponse)return decorate(googleResponse)
  if(path==='/mcp'){
   const identity=await mcpIdentity(db,req);requireScope(identity,'ailp:read')
   if(req.method!=='POST')throw new HttpError(405,'This stateless MCP endpoint accepts POST requests')
   let parsed;try{parsed=JSON.parse(body)}catch{throw new HttpError(400,'Invalid JSON')}
   const server=createMcpServer(db,identity),transport=new WebStandardStreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true})
   await server.connect(transport)
   try{return decorate(await transport.handleRequest(req,{parsedBody:parsed}))}finally{await server.close()}
  }
  const response=await oauthRoute(db,req,path,body)
  return decorate(response||Response.json({error:'not_found'},{status:404}))
 }catch(error){
  const status=error instanceof HttpError?error.status:500
  if(status===401)headers['www-authenticate']=`Bearer resource_metadata="https://dec-site.netlify.app/.well-known/oauth-protected-resource/ailp-mcp/mcp", scope="ailp:read", error="invalid_token"`
  return decorate(Response.json({error:error instanceof HttpError?error.code:'server_error',error_description:error instanceof HttpError?error.message:'AILP MCP request failed. Please retry or check AILP status.'},{status}))
 }
}}
