import { unzipSync, strFromU8 } from './vendor/fflate.js'
const posix={dirname:p=>p.includes('/')?p.slice(0,p.lastIndexOf('/')):'.',join:(...parts)=>parts.join('/'),normalize:p=>{const out=[];for(const x of p.split('/')){if(x==='.'||x==='')continue;if(x==='..')out.pop();else out.push(x)}return out.join('/')}}
export function checkZip(base64) {
  const bytes=Uint8Array.from(atob(base64||''),c=>c.charCodeAt(0))
  if(!bytes.length||bytes.length>3*1024*1024) throw new Error('ZIPは3MB以下にしてください。画像を圧縮してください。')
  let total=0,count=0
  const raw=unzipSync(bytes,{filter:f=>{total+=f.originalSize;count++;if(total>30*1024*1024||count>500) throw new Error('展開後30MB・500ファイル以内にしてください。');return !f.name.endsWith('/')}})
  const files={}
  for(const [name,data] of Object.entries(raw)) {
    if(name.startsWith('__MACOSX/')||name.endsWith('.DS_Store')) continue
    if(name.includes('\\')||name.startsWith('/')||name.split('/').some(p=>p==='..'||p.startsWith('.'))||name.includes(':')) throw new Error(`不正なパス: ${name}`)
    if(!/\.(html?|css|js|mjs|json|png|jpe?g|webp|gif|svg|ico|avif|woff2?|ttf|otf|mp4|webm|pdf|txt)$/i.test(name)) throw new Error(`対応外ファイル: ${name}`)
    files[name]=data
  }
  let prefix=''
  if(!files['index.html']) {const indexes=Object.keys(files).filter(n=>/^[^/]+\/index.html$/.test(n));if(indexes.length!==1) throw new Error('ZIP直下（または1つのフォルダ内）にindex.htmlを入れてください。');prefix=indexes[0].slice(0,-10)}
  const normalized=Object.fromEntries(Object.entries(files).filter(([n])=>n.startsWith(prefix)).map(([n,d])=>[n.slice(prefix.length),d]))
  const missing=[]
  for(const [name,data] of Object.entries(normalized)) {
    if(!/\.(html?|css)$/i.test(name)) continue
    const text=strFromU8(data)
    const refs=[...text.matchAll(/(?:src|href)\s*=\s*["']([^"']+)["']|url\(\s*["']?([^\s)'";]+)["']?\s*\)/gi)]
    for(const m of refs){const ref=m[1]||m[2];if(/^(?:[a-z][a-z0-9+.-]*:|\/\/|#|\?)/i.test(ref))continue;if(ref.startsWith('/'))throw new Error(`相対パスに直してください: ${name} → ${ref}`);let target;try{target=posix.normalize(posix.join(posix.dirname(name),decodeURIComponent(ref.split(/[?#]/)[0])))}catch{throw new Error(`URLが不正: ${ref}`)}if(target.endsWith('/'))target+='index.html';if(!normalized[target])missing.push(`${name} → ${ref}`)}
  }
  if(missing.length)throw new Error('参照先が不足しています:\n'+missing.slice(0,15).join('\n'))
  return normalized
}
