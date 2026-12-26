import assert from 'node:assert/strict'
import {ensureResources} from '../AILP/front/public/google-measurement.js'
const properties=[],dataStreams=[],containers=[],writes=[]
const api=async(path,options={})=>{
 if(options.method==='POST'){
  writes.push({path,...options})
  if(path==='properties'){const p={...options.body,name:'properties/123'};properties.push(p);return p}
  if(path.endsWith('/dataStreams')){const s={...options.body,name:'properties/123/dataStreams/1',webStreamData:{...options.body.webStreamData,measurementId:'G-TEST'}};dataStreams.push(s);return s}
  if(path.endsWith('/containers')){const c={...options.body,path:'accounts/2/containers/3',publicId:'GTM-TEST'};containers.push(c);return c}
 }
 if(path.startsWith('properties?'))return {properties}
 if(path.includes('/dataStreams'))return {dataStreams}
 if(path.includes('/containers'))return {container:containers}
 throw new Error('Unexpected path '+path)
}
const input={gaAccount:'accounts/1',gtmAccount:'accounts/2',lpId:'test-id',name:'Test Salon LP1',pageUrl:'https://example.com/client/lp1/'}
const first=await ensureResources(api,input)
assert.equal(first.property,'properties/123');assert.equal(first.measurement,'G-TEST');assert.equal(first.container.publicId,'GTM-TEST');assert.equal(writes.length,3)
assert.equal(properties[0].timeZone,'Asia/Tokyo');assert.equal(properties[0].currencyCode,'JPY')
await ensureResources(api,input);assert.equal(writes.length,3)
assert.ok(!writes.some(w=>/accessBindings|user_permissions/.test(w.path)))
await assert.rejects(()=>ensureResources(api,{...input,gaAccount:'invalid'}),/アカウント/)
console.log('Resource creation tests passed: GA4 property, stream, container, timezone/currency, reuse on retry, no service-account permission changes, invalid account rejection')
