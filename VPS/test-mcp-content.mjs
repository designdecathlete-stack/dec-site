import assert from 'node:assert/strict'
import {validateDraftFiles} from './src/worker/mcp-content.js'
assert.equal(validateDraftFiles({'index.html':'<html>hello</html>','css/main.css':'body{color:red}'}).length,2)
for(const path of ['../index.html','/index.html','.env','a/../../b.js','config.php','a\\index.html'])assert.throws(()=>validateDraftFiles({[path]:'x'}),/relative/)
assert.throws(()=>validateDraftFiles({}),/1-50/)
assert.throws(()=>validateDraftFiles({'index.html':'あ'.repeat(800000)}),/2 MB/)
console.log('MCP draft file boundary tests passed')
