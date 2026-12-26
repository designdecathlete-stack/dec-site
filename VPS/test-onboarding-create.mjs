import assert from 'node:assert/strict'
import {createOnboardingRecords} from './src/api/onboarding.js'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
function mock(options={}){
 const state={client:options.duplicate?{id:'existing'}:null,lp:null,job:null,deletes:0,writes:0}
 const db={from(table){let operation='read',value
  const query={select:()=>query,eq:()=>query,insert(v){operation='insert';value=v;return query},delete(){operation='delete';return query},async single(){
   state.writes++
   if(table==='clients'){state.client={id:'client',...value};return {data:state.client}}
   if(table==='lp_projects'){if(options.lpFail)return {error:new Error('LP failed')};state.lp={id:'lp',...value};return {data:state.lp}}
   if(options.jobFail)return {error:new Error('Queue failed')}
   state.job=value
   return options.lostAck?{error:new Error('Lost acknowledgement')}:{data:value}
  },async maybeSingle(){return {data:table==='clients'?state.client:state.job}},then(resolve){if(operation==='delete'){state.deletes++;state.client=null;state.lp=null}return Promise.resolve({data:null}).then(resolve)}}
  return query
 }}
 return {db,state}
}
const input={name:'Sample',slug:'sample',source:'sample'}
let {db,state}=mock()
let result=await createOnboardingRecords(db,input)
assert.equal(result.lp_project_id,'lp')
assert.equal(result.job.payload.upload_input.source,'sample')
assert.equal(result.job.payload.upload_input.zip,'')
assert.equal(state.deletes,0)
;({db,state}=mock({duplicate:true}))
await assert.rejects(()=>createOnboardingRecords(db,input),/URL名/)
assert.equal(state.writes,0)
for(const options of [{lpFail:true},{jobFail:true}]){
 ;({db,state}=mock(options))
 await assert.rejects(()=>createOnboardingRecords(db,input))
 assert.equal(state.deletes,1)
 assert.equal(state.client,null)
}
;({db,state}=mock({lostAck:true}))
result=await createOnboardingRecords(db,input)
assert.equal(result.job.id,state.job.id)
assert.equal(state.deletes,0)
const source=readFileSync(new URL('../AILP/front/public/app.js',import.meta.url),'utf8')
const start=source.indexOf('function clientOnboarding(){'),end=source.indexOf('\nasync function onboardingAction',start)
const context={currentAuth:()=>({isAdmin:true}),onboardingState:{step:2,values:{source:'sample'}},dashboardState:{rows:[]},escapeHtml:value=>String(value),onboardingField:()=>'',loadingDots:()=>''}
runInNewContext(source.slice(start,end),context)
assert.match(context.clientOnboarding(),/data-onboarding-zip hidden/)
assert.match(context.clientOnboarding(),/ZIPは不要/)
context.onboardingState.step=3;context.onboardingState.serviceEmail='service@example.com'
const view=context.clientOnboarding()
assert.match(view,/display:flex;align-items:center;gap:8px/)
assert.match(view,/data-onboarding-action="copy">コピー/)
assert.doesNotMatch(view,/メールをコピー/)
console.log('Sample creation, duplicate protection, cleanup, lost response recovery and sample/copy UI passed')
