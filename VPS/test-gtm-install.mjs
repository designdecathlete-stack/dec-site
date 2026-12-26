import assert from 'node:assert/strict'
import {mkdtemp,mkdir,writeFile,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve,sep} from 'node:path'
import {execFileSync} from 'node:child_process'
import {createGtmPreview} from './src/worker/git.js'
const dir=await mkdtemp(join(tmpdir(),'ailp-gtm-test-'))
const git=(...args)=>execFileSync('git',args,{cwd:dir,stdio:'pipe'})
try{
 git('init');git('config','user.name','Test');git('config','user.email','test@example.invalid');await mkdir(join(dir,'client/lp1'),{recursive:true});const original='<!doctype html><html><head></head><body>Original</body></html>';await writeFile(join(dir,'client/lp1/index.html'),original);git('add','.');git('commit','-m','initial')
 const result=await createGtmPreview({config:{gitAuthorName:'Test',gitAuthorEmail:'test@example.invalid'},workspace:{repo:dir},folderPath:'client/lp1',sourcePath:'client/lp1',containerId:'GTM-TEST',branchName:'test',versionSlug:'gtm-test'})
 const html=await readFile(join(dir,result.previewPath,'index.html'),'utf8');assert.ok(html.includes('gtm.js'));assert.ok(html.includes('ns.html?id=GTM-TEST'));assert.equal(await readFile(join(dir,'client/lp1/index.html'),'utf8'),original)
 const implicit='<!doctype html><html lang="ja"><title>Sample</title><style>main{color:red}</style><main><h1>Sample</h1></main></html>'
 await writeFile(join(dir,'client/lp1/index.html'),implicit)
 const sample=await createGtmPreview({config:{gitAuthorName:'Test',gitAuthorEmail:'test@example.invalid'},workspace:{repo:dir},folderPath:'client/lp1',sourcePath:'client/lp1',containerId:'GTM-TEST',branchName:'test',versionSlug:'gtm-implicit'})
 const normalized=await readFile(join(dir,sample.previewPath,'index.html'),'utf8')
 assert.match(normalized,/<head>[\s\S]*gtm\.js[\s\S]*<title>Sample<\/title>/)
 assert.match(normalized,/<body>[\s\S]*ns\.html[\s\S]*<main><h1>Sample<\/h1><\/main>/)
 assert.equal(await readFile(join(dir,'client/lp1/index.html'),'utf8'),implicit)
 await writeFile(join(dir,'client/lp1/index.html'),original.replace('</head>','<script src="https://www.googletagmanager.com/gtm.js?id=GTM-OTHER"></script></head>'))
 await assert.rejects(()=>createGtmPreview({config:{},workspace:{repo:dir},folderPath:'client/lp1',sourcePath:'client/lp1',containerId:'GTM-TEST',branchName:'test',versionSlug:'gtm-blocked'}),/別のGTM/)
 console.log('GTM LP installation tests passed: two snippets, production unchanged, different container blocked')
}finally{if(resolve(dir).startsWith(resolve(tmpdir())+sep))await rm(dir,{recursive:true,force:true})}
