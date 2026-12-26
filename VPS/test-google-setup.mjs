import assert from 'node:assert/strict'
import vm from 'node:vm'
import {prepare,publish,trackerCode,eventTag} from '../AILP/front/public/google-measurement.js'
const container={path:'accounts/1/containers/2',publicId:'GTM-TEST',name:'Test'}
const writes=[];let id=0
const mock=async(path,opts={})=>{if(path.endsWith('/versions:live'))return {fingerprint:'base',containerVersionId:'1',tag:[]};writes.push({path,...opts});if(path.endsWith(':create_version'))return {containerVersion:{path:container.path+'/versions/2',fingerprint:'v2',containerVersionId:'2'}};if(path.endsWith('/workspaces'))return {path:container.path+'/workspaces/3',tagManagerUrl:'https://tagmanager.google.com/'};return {triggerId:String(++id),name:opts.body?.name}}
const plan=await prepare(mock,{container,measurement:'G-TEST',pageUrl:'https://example.com/client/lp1/',reservation:'https://booking.example.com/salon',lpId:'lp-1'},()=>{},()=>{})
assert.equal(plan.events.length,6)
assert.ok(writes.filter(w=>w.path.endsWith('/tags')).every(w=>['oncePerEvent','oncePerLoad','unlimited'].includes(w.body.tagFiringOption)))
assert.match(writes.find(w=>w.path.endsWith('/workspaces')).body.name,/^AILP client-lp1 \d{14}$/)
assert.equal(writes.filter(w=>w.path.endsWith('/tags')&&w.body.type==='gaawe').length,6)
assert.ok(writes.filter(w=>w.path.endsWith('/triggers')).every(w=>w.body.filter.some(f=>f.parameter.some(p=>p.value==='/client/lp1/'))))
assert.ok(writes.filter(w=>w.path.endsWith('/tags')).every(w=>w.body.notes==='AILP managed lp-1'))
let published=false
await assert.rejects(()=>publish(async path=>{if(path.endsWith('/versions:live'))return {fingerprint:'changed',containerVersionId:'9'};published=true},plan),/変更/)
assert.equal(published,false)
await assert.rejects(()=>prepare(async()=>({tag:[{name:'Existing',type:'gaawe',parameter:[{key:'eventName',value:'ailp_line_click'}]}]}),{container,measurement:'G-TEST',pageUrl:'https://example.com/client/lp1/',lpId:'lp-1'},()=>{},()=>{}),/重複/)
const listeners={};const win={dataLayer:[],scrollY:0,innerHeight:1000,addEventListener:(event,fn)=>{listeners[event]=fn},requestAnimationFrame:fn=>fn()}
const doc={documentElement:{scrollHeight:1000},body:{scrollHeight:1000},readyState:'complete',addEventListener:(event,fn)=>{listeners[event]=fn}}
const context={window:win,document:doc,location:{hostname:'example.com',pathname:'/client/lp1/'},URL};vm.createContext(context)
const script=trackerCode('https://example.com/client/lp1/','https://booking.example.com/salon').replace(/^<script>|<\/script>$/g,'');vm.runInContext(script,context)
assert.deepEqual(win.dataLayer.map(x=>x.event),['ailp_scroll_25','ailp_scroll_50','ailp_scroll_75','ailp_scroll_90'])
listeners.scroll();assert.equal(win.dataLayer.length,4)
listeners.click({target:{closest:()=>({href:'https://lin.ee/abc',textContent:'LINE相談'})}});assert.equal(win.dataLayer.at(-1).event,'ailp_line_click')
vm.runInContext(script,context);assert.equal(win.dataLayer.length,5)
assert.throws(()=>trackerCode('http://example.com',''),/HTTPS/)
console.log('Google setup tests passed: scoped triggers, six tags, owned objects, conflict protection, duplicate protection, scroll thresholds, LINE clicks, one-time installation, URL validation')
