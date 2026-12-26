import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
const source=readFileSync(new URL('../AILP/front/public/app.js',import.meta.url),'utf8')
const extract=name=>{const start=source.indexOf(`function ${name}(`);return source.slice(start,source.indexOf('\nfunction ',start+1))}
const row={lp_project_id:'lp1',lp_name:'Sample LP1',folder_path:'sample/lp1',public_url:'https://example.com/sample/lp1/',ga4_property_id:'123',ga4_page_path:'/sample/lp1/',latest_sync_status:'succeeded'}
const setting={lp_project_id:'lp1',ga4_property_id:'123',ga4_measurement_id:'G-ABC123',gtm_container_id:'GTM-ABC123',ga4_page_path:'/sample/lp1/',is_active:true}
const context={URL,dashboardState:{analyticsSettingsLoaded:true,analyticsSettings:[]},escapeHtml:value=>String(value??'').replaceAll('<','&lt;'),currentAuth:()=>({isAdmin:true})}
for(const name of ['lpMeasurementIssues','clientMeasurementPanel'])runInNewContext(extract(name),context)
assert.equal(context.lpMeasurementIssues(row,setting).length,0)
assert.ok(context.lpMeasurementIssues(row,null).includes('GTMコンテナ未設定'))
assert.ok(context.lpMeasurementIssues(row,{...setting,is_active:false}).includes('GA4同期が無効'))
assert.ok(context.lpMeasurementIssues(row,{...setting,ga4_page_path:'/another/'}).includes('計測ページパスが公開URLと不一致'))
assert.ok(context.lpMeasurementIssues({...row,latest_sync_status:'failed'},setting).includes('GA4同期失敗'))
context.dashboardState.analyticsSettings=[{...setting,gtm_container_id:null}]
let html=context.clientMeasurementPanel([row])
assert.match(html,/data-lp-id="lp1"/)
assert.match(html,/GTMコンテナ未設定/)
assert.doesNotMatch(html,/GA4プロパティ未設定/)
context.dashboardState.analyticsSettings=[setting]
html=context.clientMeasurementPanel([row])
assert.doesNotMatch(html,/data-action="client-setup"/)
context.dashboardState.analyticsSettingsLoaded=false
assert.doesNotMatch(context.clientMeasurementPanel([row]),/GTMコンテナ未設定/)
assert.match(source,/if\(button.dataset.lpId\)setSelectedLpFromId\(button.dataset.lpId\);openGoogleSetup\(\)/)
console.log('Per-LP measurement gaps, path matching, loading state and correct setup target passed')
