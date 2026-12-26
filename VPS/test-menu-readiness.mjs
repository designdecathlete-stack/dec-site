import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
const source=readFileSync(new URL('../AILP/front/public/app.js',import.meta.url),'utf8')
const html=readFileSync(new URL('../AILP/front/index.html',import.meta.url),'utf8')
const extract=name=>{
 const start=source.indexOf(`function ${name}(`),end=source.indexOf('\nfunction ',start+1)
 return source.slice(start,end)
}
const row={lp_project_id:'sample',client_id:'client',client_name:'Sample',lp_name:'Sample LP',ga4_connection_status:'configured',latest_sync_status:'succeeded'}
const customer={id:'client',name:'Sample',slug:'sample',updated_at:'2026-12-26T00:00:00Z',notes:JSON.stringify({contact:'old',custom:'preserve'})}
const context={demoMenus:{'meta-ads':'requirements pending'},customerState:{records:{client:customer},saving:{},errors:{}},dashboardState:{recentJobs:[{id:'new',lp_project_id:'sample',job_type:'apply_to_draft',status:'succeeded'},{id:'old',lp_project_id:'sample',job_type:'apply_to_draft',status:'failed'},{id:'proposal',lp_project_id:'sample',job_type:'propose_improvements',status:'failed',error_message:'timeout'}]},currentDashboardRows:()=>[row],getSelectedDashboardRow:()=>row,escapeHtml:value=>String(value),page:'customer-info',notice:()=>{},loadDashboardData:async()=>{},renderWithDetailMenu:()=>{},setTimeout}
for(const name of ['parseClientNotes','operationalAlerts','renderMenuDemo'])runInNewContext(extract(name),context)
assert.equal(context.parseClientNotes('legacy memo').memo,'legacy memo')
assert.equal(context.parseClientNotes('{"contact":"name"}').contact,'name')
let items=context.operationalAlerts()
assert.equal(items.length,1)
assert.equal(items[0].job.id,'proposal')
row.latest_sync_status='failed';row.latest_sync_error_message='forbidden'
assert.equal(context.operationalAlerts()[0].title,'GA4同期失敗')
assert.match(context.renderMenuDemo('<button>send</button>','meta-ads'),/fieldset disabled/)
assert.equal(context.renderMenuDemo('real','settings'),'real')
for(const key of ['initial-production','meta-ads','google-ads'])assert.match(html,new RegExp(`data-detail-page="${key}"[^>]*>.*（デモ）`))
assert.doesNotMatch(html,/アラート <b class="danger">2/)
let payload,filters={},writes=0
const inputs={name:{value:'Updated'},contact:{value:'Contact'},email:{value:'test@example.com',checkValidity:()=>true},memo:{value:'Memo'}}
const button={disabled:false}
context.document={querySelector:selector=>{const key=selector.match(/data-customer="(.*?)"/);return key?inputs[key[1]]:button}}
const query={update:value=>{payload=value;writes++;return query},eq:(key,value)=>{filters[key]=value;return query},select:()=>query,maybeSingle:async()=>({data:{...customer,name:payload.name,notes:payload.notes,updated_at:'new'},error:null})}
context.currentAuth=()=>({isAdmin:true,supabase:{from:()=>query}})
const saveStart=source.indexOf('async function saveCustomerInfo('),saveEnd=source.indexOf('\nfunction operationalAlerts',saveStart)
runInNewContext(source.slice(saveStart,saveEnd),context)
await context.saveCustomerInfo()
assert.equal(filters.id,'client')
assert.equal(filters.updated_at,customer.updated_at)
assert.equal(JSON.parse(payload.notes).custom,'preserve')
assert.equal(context.customerState.records.client.name,'Updated')
context.currentAuth=()=>({isAdmin:false})
await context.saveCustomerInfo()
assert.equal(writes,1)
console.log('Menu demo labels, alert recovery/deduplication, client persistence and admin guard passed')
