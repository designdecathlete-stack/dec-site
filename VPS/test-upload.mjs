import assert from 'node:assert/strict'
import {zipSync,strToU8} from 'fflate'
import {checkZip} from './src/api/lp-upload.js'
const zip=files=>Buffer.from(zipSync(Object.fromEntries(Object.entries(files).map(([k,v])=>[k,strToU8(v)])))).toString('base64')
assert.ok(checkZip(zip({'index.html':'<link href="css/a.css"><img src="images/a.webp">','css/a.css':'body{}','images/a.webp':'image'}))['index.html'])
assert.ok(checkZip(zip({'site/index.html':'<h1>OK</h1>'}))['index.html'])
assert.throws(()=>checkZip(zip({'index.html':'<img src="missing.png">'})),/不足/)
assert.throws(()=>checkZip(zip({'index.html':'ok','evil.php':'bad'})),/対応外/)
assert.throws(()=>checkZip(zip({'index.html':'ok','../escape.js':'bad'})),/不正/)
assert.throws(()=>checkZip(zip({'index.html':'<img src="/images/a.png">'})),/相対パス/)
console.log('ZIP validation: 6 checks passed')
