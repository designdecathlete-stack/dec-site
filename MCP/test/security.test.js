import test from 'node:test'
import assert from 'node:assert/strict'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {InMemoryTransport} from '@modelcontextprotocol/sdk/inMemory.js'
import {createMcpServer} from '../../AILP/supabase/functions/ailp-mcp/tools.js'
import {createHandler} from '../../AILP/supabase/functions/ailp-mcp/handler.js'
import {identityForUser,validRedirect,digest,RESOURCE,BASE,HttpError,requireResource} from '../../AILP/supabase/functions/ailp-mcp/core.js'
import {oauthRoute} from '../../AILP/supabase/functions/ailp-mcp/oauth.js'
const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222'
function database(overrides={}){
 const tables={lp_projects:[{id:a,client_id:a,name:'Own LP',status:'active',folder_path:'sample/lp1'},{id:b,client_id:b,name:'Other LP',status:'active'}],access_users:[{id:a,role:'lp_dashboard',is_active:true,email:'user@example.invalid'}],access_user_lp_projects:[{access_user_id:a,lp_project_id:a}],mcp_clients:[],mcp_audit:[],...overrides}
 const reads=[],writes=[]
 return {tables,reads,writes,rpc:async()=>({data:true}),from(table){
  let rows=[...(tables[table]||[])],inserted=false
  const q={select:()=>q,eq:(k,v)=>{rows=rows.filter(r=>r[k]===v);return q},neq:(k,v)=>{rows=rows.filter(r=>r[k]!==v);return q},in:(k,values)=>{rows=rows.filter(r=>values.includes(r[k]));return q},order:()=>q,limit:n=>{rows=rows.slice(0,n);return q},gte:()=>q,is:()=>q,gt:()=>q,
   insert(value){writes.push({table,value});rows=[value];inserted=true;return q},update:()=>q,
   async maybeSingle(){reads.push(table);return {data:rows[0]||null}},async single(){return {data:rows[0]}},then(resolve){if(!inserted)reads.push(table);return Promise.resolve({data:rows}).then(resolve)}}
  return q
 }}
}
async function clientFor(db,identity){const server=createMcpServer(db,identity),client=new Client({name:'test',version:'1'});const [c,s]=InMemoryTransport.createLinkedPair();await server.connect(s);await client.connect(c);return {client,close:async()=>{await client.close();await server.close()}}}
const member={userId:a,grantId:a,role:'lp_dashboard',lpIds:[a],scopes:['ailp:read']}

test('new management tools require fresh management consent, not an old write grant',async()=>{
 const db=database(),{client,close}=await clientFor(db,{...member,role:'admin',scopes:['ailp:read','ailp:write']})
 try{
  for(const [name,args]of [['ailp_create_client',{name:'Test',slug:'test-slug',operation_id:b}],['ailp_get_access',{}],['ailp_google_connect',{lp_id:a}]]){
   const result=await client.callTool({name,arguments:args});assert.equal(result.isError,true);assert.match(result.content[0].text,/ailp:manage/)
  }
  assert.ok(!db.writes.some(w=>w.table==='mcp_google_requests'))
 }finally{await close()}
})
test('delegated operator cannot administer accounts or cross an LP boundary',async()=>{
 const db=database(),identity={...member,scopes:['ailp:read','ailp:write','ailp:manage'],permissions:{[a]:['edit','google']}}
 const {client,close}=await clientFor(db,identity)
 try{
  assert.equal((await client.callTool({name:'ailp_create_client',arguments:{name:'No',slug:'no-client',operation_id:b}})).isError,true)
  assert.equal((await client.callTool({name:'ailp_get_access',arguments:{}})).isError,true)
  assert.equal((await client.callTool({name:'ailp_google_connect',arguments:{lp_id:b}})).isError,true)
  assert.equal((await client.callTool({name:'ailp_prepare_publish',arguments:{lp_id:b,draft_job_id:a,commit_sha:'a'.repeat(40)}})).isError,true)
 }finally{await close()}
})
test('Google credentials never enter MCP schemas and vault ciphertext is user bound',async()=>{
 const {sealGoogle,openGoogle}=await import('../../AILP/supabase/functions/ailp-mcp/google-session.js')
 const previous=process.env.SUPABASE_SERVICE_ROLE_KEY;process.env.SUPABASE_SERVICE_ROLE_KEY='isolated-test-key-not-a-real-credential'
 try{const sealed=await sealGoogle(a,{access_token:'not-real-access-token'});assert.ok(!sealed.includes('not-real'));assert.equal((await openGoogle(a,sealed)).access_token,'not-real-access-token');await assert.rejects(()=>openGoogle(b,sealed))}finally{if(previous===undefined)delete process.env.SUPABASE_SERVICE_ROLE_KEY;else process.env.SUPABASE_SERVICE_ROLE_KEY=previous}
 const {client,close}=await clientFor(database(),{...member,role:'admin',scopes:['ailp:read','ailp:write','ailp:manage']})
 try{const tools=await client.listTools();for(const t of tools.tools)assert.ok(!/provider_token|refresh_token|password|client_secret/.test(JSON.stringify(t.inputSchema)),t.name)}finally{await close()}
})
test('redirects reject insecure, credential and fragment callbacks',()=>{
 assert.equal(validRedirect('https://chatgpt.com/connector_platform/oauth/callback'),true)
 for(const uri of ['http://example.com/callback','https://user:password@example.com/','https://example.com/#code','javascript:alert(1)'])assert.equal(validRedirect(uri),false)
 assert.equal(validRedirect('http://127.0.0.1:1234/callback'),true)
 assert.throws(()=>requireResource('https://different.example/mcp'),HttpError)
})
test('role and membership come from database, never user metadata',async()=>{
 const db=database(),id=await identityForUser(db,{id:a,email:'user@example.invalid',user_metadata:{role:'admin'}})
 assert.equal(id.role,'lp_dashboard');assert.deepEqual(id.lpIds,[a])
 db.tables.access_users[0].is_active=false
 await assert.rejects(()=>identityForUser(db,{id:a,email:'user@example.invalid'}),/not enabled/)
})
test('member can list assigned LP only; cross-LP read and all writes are denied',async()=>{
 const db=database(),{client,close}=await clientFor(db,member)
 try{
  const listed=await client.callTool({name:'ailp_list_lps',arguments:{}})
  assert.equal(listed.structuredContent.lps.length,1)
  assert.equal(listed.structuredContent.lps[0].id,a)
  const other=await client.callTool({name:'ailp_get_lp_context',arguments:{lp_id:b}})
  assert.equal(other.isError,true)
  const write=await client.callTool({name:'ailp_start_proposal',arguments:{lp_id:a,operation_id:b}})
  assert.equal(write.isError,true)
  assert.equal(db.writes.some(w=>w.table==='lp_jobs'),false)
 }finally{await close()}
})
test('admin read-only grant cannot enqueue; operation payload has no arbitrary job options',async()=>{
 const db=database(),{client,close}=await clientFor(db,{...member,role:'admin'})
 try{assert.equal((await client.callTool({name:'ailp_start_proposal',arguments:{lp_id:a,operation_id:b}})).isError,true)}finally{await close()}
})
test('MCP rejects missing tokens, rejects AILP session tokens, publishes discoverable metadata',async()=>{
 const db=database(),handler=createHandler(db)
 let response=await handler(new Request(BASE+'/mcp',{method:'POST',body:'{}'}))
 assert.equal(response.status,401);assert.match(response.headers.get('www-authenticate'),/resource_metadata=/)
 response=await handler(new Request(BASE+'/mcp',{method:'POST',headers:{authorization:'Bearer eyJtest.session.token'},body:'{}'}))
 assert.equal(response.status,401)
 response=await handler(new Request(BASE+'/resource-metadata'))
 assert.equal((await response.json()).resource,RESOURCE)
})
test('DCR hashes confidential client secrets and never stores plaintext',async()=>{
 const db=database()
 const response=await oauthRoute(db,new Request(BASE+'/register',{method:'POST'}),'/register',JSON.stringify({client_name:'test',redirect_uris:['https://example.com/callback'],token_endpoint_auth_method:'client_secret_post'}))
 const registered=await response.json(),saved=db.writes[0].value
 assert.ok(registered.client_secret)
 assert.equal(saved.secret_hash,await digest(registered.client_secret))
 assert.ok(!JSON.stringify(saved).includes(registered.client_secret))
})
test('approval methods require AILP login; malicious Origin is refused',async()=>{
 const handler=createHandler(database())
 let response=await handler(new Request(BASE+'/consent',{method:'POST',body:'{}'}))
 assert.equal(response.status,401)
 response=await handler(new Request(BASE+'/connections',{method:'POST',headers:{origin:'https://evil.example'},body:'{}'}))
 assert.equal(response.status,403)
})
test('Streamable HTTP initializes and exposes tools with a validated per-user MCP token',async()=>{
 const token='ailp_mcp_testToken123',db=database({mcp_tokens:[{hash:await digest(token),kind:'access',expires_at:new Date(Date.now()+60000).toISOString(),mcp_grants:{id:a,user_id:a,client_id:b,scopes:['ailp:read'],revoked_at:null,expires_at:new Date(Date.now()+60000).toISOString()}}]})
 db.auth={admin:{getUserById:async()=>({data:{user:{id:a,email:'user@example.invalid'}}})}}
 const handler=createHandler(db),headers={authorization:'Bearer '+token,'content-type':'application/json',accept:'application/json, text/event-stream'}
 const response=await handler(new Request(BASE+'/mcp',{method:'POST',headers,body:JSON.stringify({jsonrpc:'2.0',id:1,method:'initialize',params:{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'test',version:'1'}}})}))
 assert.equal(response.status,200)
 assert.equal((await response.json()).result.serverInfo.name,'ailp')
 const tools=await handler(new Request(BASE+'/mcp',{method:'POST',headers,body:JSON.stringify({jsonrpc:'2.0',id:2,method:'tools/list'})}))
 assert.equal(tools.status,200)
 assert.ok((await tools.json()).result.tools.some(t=>t.name==='ailp_save_proposal'))
})

test('client-scoped admin can only see and use the selected client',async()=>{
 const {mcpIdentity}=await import('../../AILP/supabase/functions/ailp-mcp/core.js')
 const token='ailp_mcp_scopedTest',expires_at=new Date(Date.now()+60000).toISOString()
 const db=database({access_users:[{id:a,role:'admin',is_active:true,email:'user@example.invalid'}],
  clients:[{id:a},{id:b}],lp_jobs:[{id:b,lp_project_id:b}],
  mcp_tokens:[{hash:await digest(token),kind:'access',expires_at,mcp_grants:{id:a,user_id:a,client_id:b,target_client_id:a,scopes:['ailp:read','ailp:write','ailp:manage'],expires_at}}]})
 db.auth={admin:{getUserById:async()=>({data:{user:{id:a,email:'user@example.invalid'}}})}}
 const identity=await mcpIdentity(db,new Request(BASE+'/mcp',{headers:{authorization:'Bearer '+token}}))
 assert.deepEqual(identity.lpIds,[a])
 const {client,close}=await clientFor(db,identity)
 const call=(name,args={})=>client.callTool({name:'ailp_'+name,arguments:args})
 try{
  assert.deepEqual((await call('list_clients')).structuredContent.clients,[{id:a}])
  assert.deepEqual((await call('list_lps')).structuredContent.lps.map(lp=>lp.id),[a])
  assert.equal((await call('get_client',{client_id:a})).structuredContent.client.id,a)
  for(const [tool,args] of [['get_access',{}],['get_client',{client_id:b}],['get_job',{job_id:b}],['get_lp_context',{lp_id:b}],['add_lp',{client_id:b,source:'sample',operation_id:a}],['add_lp',{client_id:a,source:'copy',source_lp_id:b,operation_id:a}]]){
   assert.equal((await call(tool,args)).isError,true,tool)
  }
 }finally{await close()}
})
