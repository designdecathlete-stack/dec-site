// Explicit opt-in. Creates a temporary test identity; never queues work or edits an LP.
import assert from 'node:assert/strict'
import {randomBytes,createHash,randomUUID} from 'node:crypto'
import {createClient} from '@supabase/supabase-js'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js'
if(process.env.AILP_MCP_LIVE_TEST!=='1')throw new Error('Set AILP_MCP_LIVE_TEST=1 to run isolated live authentication checks')
const base='https://dec-site.netlify.app/ailp-mcp',resource=base+'/mcp'
const db=createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}})
const login=createClient(process.env.SUPABASE_URL,'sb_publishable_2DsoZRHEzJl14DFSCxHslQ_4gjQvigo',{auth:{persistSession:false,autoRefreshToken:false}})
const checked=async q=>{const r=await q;if(r.error)throw new Error('Live check database operation failed');return r.data}
let user,access,clientId,client
const post=async(path,data,token)=>{
 const r=await fetch(base+path,{method:'POST',headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token,origin:'https://dec-site.netlify.app'}:{})},body:JSON.stringify(data)})
 return {status:r.status,body:await r.json()}
}
const tokenRequest=async data=>{const r=await fetch(base+'/token',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams(data)});return {status:r.status,body:await r.json()}}
try{
 const own=await checked(db.from('lp_projects').select('id').eq('folder_path','google-sample/lp1').single())
 const other=(await checked(db.from('lp_projects').select('id').neq('id',own.id).limit(1)))[0]
 const email='mcp-check-'+randomUUID()+'@example.invalid',password=randomBytes(36).toString('base64url')
 const created=await db.auth.admin.createUser({email,password,email_confirm:true});if(created.error)throw new Error('Could not create isolated test user');user=created.data.user
 access=await checked(db.from('access_users').insert({email,full_name:'Temporary MCP isolation check',role:'lp_dashboard',is_active:true}).select('id').single())
 await checked(db.from('access_user_lp_projects').insert({access_user_id:access.id,lp_project_id:own.id}))
 const signed=await login.auth.signInWithPassword({email,password});if(signed.error)throw new Error('Temporary test login failed');const session=signed.data.session.access_token
 let r=await post('/register',{client_name:'AILP isolated HTTP test',redirect_uris:['https://example.invalid/mcp/callback'],token_endpoint_auth_method:'none'})
 assert.equal(r.status,201);clientId=r.body.client_id
 const verifier=randomBytes(48).toString('base64url'),challenge=createHash('sha256').update(verifier).digest('base64url')
 async function authorize(){
  const query=new URLSearchParams({client_id:clientId,redirect_uri:'https://example.invalid/mcp/callback',resource,response_type:'code',scope:'ailp:read ailp:write',code_challenge:challenge,code_challenge_method:'S256',state:'isolated-check'})
  const request=await fetch(base+'/authorize?'+query,{redirect:'manual'});assert.equal(request.status,302)
  const requestId=new URL(request.headers.get('location')).searchParams.get('mcp_request')
  const denied=await post('/consent',{request_id:requestId,approve:true,allow_write:true},session);assert.equal(denied.status,403)
  const granted=await post('/consent',{request_id:requestId,approve:true,allow_write:false},session);assert.equal(granted.status,200)
  return new URL(granted.body.redirect_url).searchParams.get('code')
 }
 let code=await authorize()
 const form={client_id:clientId,resource,redirect_uri:'https://example.invalid/mcp/callback',grant_type:'authorization_code',code,code_verifier:verifier}
 assert.equal((await tokenRequest({...form,code_verifier:randomBytes(48).toString('base64url')})).status,400)
 r=await tokenRequest(form);assert.equal(r.status,200);let tokens=r.body
 assert.equal((await tokenRequest(form)).status,400)
 client=new Client({name:'isolated-live-check',version:'1'})
 await client.connect(new StreamableHTTPClientTransport(new URL(resource),{requestInit:{headers:{authorization:'Bearer '+tokens.access_token}}}))
 const listed=await client.callTool({name:'ailp_list_lps',arguments:{}});assert.equal(listed.structuredContent.lps.length,1);assert.equal(listed.structuredContent.lps[0].id,own.id)
 assert.equal((await client.callTool({name:'ailp_get_lp_context',arguments:{lp_id:other.id}})).isError,true)
 assert.equal((await client.callTool({name:'ailp_start_proposal',arguments:{lp_id:own.id,operation_id:randomUUID()}})).isError,true)
 const context=await client.callTool({name:'ailp_get_lp_context',arguments:{lp_id:own.id}});assert.ok(!context.isError)
 const knowledge=await client.callTool({name:'ailp_read_knowledge',arguments:{document:'ga4-scoring-logic'}});assert.ok(!knowledge.isError)
 await checked(db.from('access_user_lp_projects').delete().eq('access_user_id',access.id))
 assert.equal((await client.callTool({name:'ailp_list_lps',arguments:{}})).structuredContent.lps.length,0)
 await checked(db.from('access_user_lp_projects').insert({access_user_id:access.id,lp_project_id:own.id}))
 const protectedTable=await login.from('mcp_grants').select('id');assert.ok(protectedTable.error)
 const firstRefresh=tokens.refresh_token
 r=await tokenRequest({client_id:clientId,resource,grant_type:'refresh_token',refresh_token:firstRefresh});assert.equal(r.status,200);tokens=r.body
 assert.equal((await tokenRequest({client_id:clientId,resource,grant_type:'refresh_token',refresh_token:firstRefresh})).status,400)
 assert.equal((await fetch(resource,{method:'POST',headers:{authorization:'Bearer '+tokens.access_token,'content-type':'application/json'},body:'{}'})).status,401)
 code=await authorize();r=await tokenRequest({...form,code});assert.equal(r.status,200);tokens=r.body
 const connections=await post('/connections',{},session);assert.equal(connections.status,200);assert.equal(connections.body.connections.length,1)
 assert.equal((await post('/disconnect',{grant_id:connections.body.connections[0].id},session)).status,200)
 assert.equal((await fetch(resource,{method:'POST',headers:{authorization:'Bearer '+tokens.access_token,'content-type':'application/json'},body:'{}'})).status,401)
 console.log('LIVE PASS: OAuth/PKCE, code replay, per-LP isolation, write denial, context/knowledge, membership removal, private-table denial, refresh rotation/replay and disconnect. No LP jobs were created.')
}finally{
 if(client)await client.close().catch(()=>{})
 if(access)await db.from('access_users').delete().eq('id',access.id)
 if(user)await db.auth.admin.deleteUser(user.id)
 if(clientId)await db.from('mcp_clients').delete().eq('id',clientId)
 console.log('Temporary test identity and OAuth client cleanup attempted.')
}
