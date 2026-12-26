import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
const source=readFileSync(new URL('../AILP/front/public/app.js',import.meta.url),'utf8')
const functionSource=name=>{const start=source.indexOf(`function ${name}(`);assert.ok(start>=0);const end=source.indexOf('\nfunction ',start+1);return source.slice(start,end)}
const rows=[{lp_project_id:'lp-a',client_id:'client-a',lp_name:'Marr LP1',client_name:'Marr',folder_path:'marr/lp1',public_url:'https://example.com/marr/lp1/'},{lp_project_id:'lp-b',client_id:'client-b',lp_name:'Google sample LP1',client_name:'Google sample',folder_path:'google-sample/lp1',public_url:'https://example.com/google-sample/lp1/'}]
const context={dashboardState:{rows},selectedLpProjectId:'lp-a',selectedClientId:'client-a',selectedVersionPreview:null,selected:{},viewerRole:'admin',lpPicker:{},document:{querySelector:()=>({style:{}})},escapeHtml:value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),toLegacySelected:row=>({name:row.lp_name,client:row.client_name})}
for(const name of ['setSelectedFromRow','currentDashboardRows','getSelectedDashboardRow','setSelectedLpFromId','enhancedSyncLpPicker','initialSettings','needsDashboardData'])runInNewContext(functionSource(name),context)
context.enhancedSyncLpPicker()
assert.equal(context.lpPicker.value,'lp-a')
assert.match(context.lpPicker.innerHTML,/value="lp-b"/)
let change
context.lpPicker.addEventListener=(_event,callback)=>{change=callback}
let renders=0
context.renderWithDetailMenu=()=>{renders++;context.enhancedSyncLpPicker()}
runInNewContext(source.match(/^lpPicker\.addEventListener\('change'.*$/m)[0],context)
change({target:{value:'lp-b'}})
assert.equal(context.selectedLpProjectId,'lp-b')
assert.equal(context.selectedClientId,'client-b')
assert.equal(context.lpPicker.value,'lp-b')
const html=context.initialSettings()
assert.match(html,/google-sample\/lp1/)
assert.match(html,/Google sample LP1/)
assert.doesNotMatch(html,/eyebee|apps\/|save-base-lp/)
assert.match(html,/openGoogleSetup/)
assert.equal(context.needsDashboardData('initial-settings'),true)
change({target:{value:'0'}})
assert.equal(context.selectedLpProjectId,'lp-b')
assert.equal(renders,1)
console.log('LP switching preserves UUID selection and displays matching initial settings')
