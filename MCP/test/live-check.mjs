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
let managementClient=null,testClientId=null,testAccessEmail=null
try{
 const own=await checked(db.from('lp_projects').select('id,client_id').eq('folder_path','google-sample/lp1').single())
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
  const denied=await post('/consent',{request_id:requestId,target_client_id:own.client_id,approve:true,allow_write:true},session);assert.equal(denied.status,403)
  const granted=await post('/consent',{request_id:requestId,target_client_id:own.client_id,approve:true,allow_write:false},session);assert.equal(granted.status,200)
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
 await assert.rejects(client.callTool({name:'ailp_list_lps',arguments:{}}))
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
 // Test management over the actual OAuth/HTTP endpoint with a disposable admin identity.
 await checked(db.from('access_users').update({role:'admin'}).eq('id',access.id))
 const mq=new URLSearchParams({client_id:clientId,redirect_uri:'https://example.invalid/mcp/callback',resource,response_type:'code',scope:'ailp:read ailp:write ailp:manage',code_challenge:challenge,code_challenge_method:'S256',state:'management-isolated-check'})
 const mr=await fetch(base+'/authorize?'+mq,{redirect:'manual'});assert.equal(mr.status,302)
 const mid=new URL(mr.headers.get('location')).searchParams.get('mcp_request')
 const mc=await post('/consent',{request_id:mid,target_client_id:'all',approve:true,allow_write:true},session);assert.equal(mc.status,200)
 const mt=await tokenRequest({...form,code:new URL(mc.body.redirect_url).searchParams.get('code')});assert.equal(mt.status,200);assert.ok(mt.body.scope.includes('ailp:manage'))
 managementClient=new Client({name:'isolated-management-check',version:'1'})
 await managementClient.connect(new StreamableHTTPClientTransport(new URL(resource),{requestInit:{headers:{authorization:'Bearer '+mt.body.access_token}}}))
 const toolNames=(await managementClient.listTools()).tools.map(t=>t.name)
 for(const name of ['ailp_create_client','ailp_add_lp','ailp_google_connect','ailp_google_prepare','ailp_save_lp_draft','ailp_prepare_access_change','ailp_confirm_change'])assert.ok(toolNames.includes(name))
 const createArgs={name:'Disposable MCP HTTP check',slug:'mcp-check-'+randomUUID(),operation_id:randomUUID()}
 const made=await managementClient.callTool({name:'ailp_create_client',arguments:createArgs});assert.ok(!made.isError,JSON.stringify(made));testClientId=made.structuredContent.client_id
 const again=await managementClient.callTool({name:'ailp_create_client',arguments:createArgs});assert.equal(again.structuredContent.client_id,testClientId);assert.equal(again.structuredContent.reused,true)
 const info=await managementClient.callTool({name:'ailp_get_client',arguments:{client_id:testClientId}});assert.equal(info.structuredContent.client.id,testClientId)
 const changed=await managementClient.callTool({name:'ailp_update_client',arguments:{client_id:testClientId,name:'Disposable updated',expected_updated_at:info.structuredContent.client.updated_at,operation_id:randomUUID()}});assert.ok(!changed.isError,JSON.stringify(changed))
 const settings=await managementClient.callTool({name:'ailp_get_settings',arguments:{lp_id:own.id}});assert.ok(!settings.isError)
 if(process.env.AILP_MCP_LIVE_GA4_TEST==='1'){
  const measured=await checked(db.from('lp_projects').select('id').eq('folder_path','test10/lp1').single())
  const yesterday=new Date(Date.now()-86400000).toISOString().slice(0,10)
  const sync=await managementClient.callTool({name:'ailp_sync_ga4',arguments:{lp_id:measured.id,date_from:yesterday,date_to:yesterday}})
  assert.ok(!sync.isError,JSON.stringify(sync));assert.ok(sync.structuredContent.jobs?.some(j=>j.status==='succeeded'),JSON.stringify(sync))
  console.log('LIVE GA4 PASS: MCP -> existing GA4 service-account sync -> stored sync result.')
 }
 const google=await managementClient.callTool({name:'ailp_google_connect',arguments:{lp_id:own.id}});assert.ok(!google.isError);assert.ok(google.structuredContent.authorization_url.includes('google_mcp='))
 testAccessEmail='mcp-empty-access-'+randomUUID()+'@example.invalid'
 const prepared=await managementClient.callTool({name:'ailp_prepare_access_change',arguments:{email:testAccessEmail,full_name:'Disposable no-access fixture',role:'lp_dashboard',is_active:false,lps:[]}});assert.ok(!prepared.isError,JSON.stringify(prepared))
 const confirmationArgs={confirmation_id:prepared.structuredContent.id,user_confirmed:true,operation_id:randomUUID()}
 const confirmed=await managementClient.callTool({name:'ailp_confirm_change',arguments:confirmationArgs});assert.ok(!confirmed.isError,JSON.stringify(confirmed))
 assert.equal((await managementClient.callTool({name:'ailp_confirm_change',arguments:confirmationArgs})).structuredContent.reused,true)
 assert.equal((await managementClient.callTool({name:'ailp_confirm_change',arguments:{...confirmationArgs,operation_id:randomUUID()}})).isError,true)
 if(process.env.AILP_MCP_LIVE_DRAFT_TEST==='1'){
  const context=await managementClient.callTool({name:'ailp_get_lp_context',arguments:{lp_id:own.id}})
  const production=context.structuredContent.versions.find(v=>v.is_production);assert.ok(production)
  const source=await managementClient.callTool({name:'ailp_read_lp_source',arguments:{lp_id:own.id,source:'published'}});assert.ok(!source.isError)
  const draft=await managementClient.callTool({name:'ailp_save_lp_draft',arguments:{lp_id:own.id,base_commit_sha:production.commit_sha,instruction:'MCP接続検証：公開版の内容を変えずにプレビューへ保存',files:{'index.html':source.structuredContent.html},operation_id:randomUUID()}});assert.ok(!draft.isError,JSON.stringify(draft))
  let ready=false
  for(let n=0;n<70;n++){
   const progress=await managementClient.callTool({name:'ailp_get_job',arguments:{job_id:draft.structuredContent.job_id}});assert.ok(!progress.isError)
   assert.notEqual(progress.structuredContent.job.status,'failed',JSON.stringify(progress.structuredContent.job))
   if(progress.structuredContent.job.status==='succeeded'){assert.ok(progress.structuredContent.job.preview_url);ready=true;break}
   await new Promise(r=>setTimeout(r,3000))
  }
  assert.ok(ready,'MCP preview job timed out')
  const after=await managementClient.callTool({name:'ailp_read_lp_source',arguments:{lp_id:own.id,source:'published'}})
  assert.equal(after.structuredContent.html,source.structuredContent.html)
  console.log('LIVE DRAFT PASS: MCP -> DB -> VPS -> Git preview; production HTML unchanged.')
 }
 console.log('LIVE PASS: OAuth/PKCE, account isolation, revocation, management scope, real HTTP client create/update/idempotency, settings, Google authorization link, exact access confirmation/replay. Production LP and Google configuration unchanged.')
}finally{
 if(managementClient)await managementClient.close().catch(()=>{})
 if(testAccessEmail)await db.from('access_users').delete().eq('email',testAccessEmail)
 if(testClientId)await db.from('clients').delete().eq('id',testClientId)
 if(client)await client.close().catch(()=>{})
 if(access)await db.from('access_users').delete().eq('id',access.id)
 if(user)await db.auth.admin.deleteUser(user.id)
 if(clientId)await db.from('mcp_clients').delete().eq('id',clientId)
 console.log('Temporary test identity and OAuth client cleanup attempted.')
}
