import {copyFile,readFile,mkdir} from 'node:fs/promises'
const root=new URL('../',import.meta.url)
const files=[['AILP/front/public/google-measurement.js','AILP/supabase/functions/ailp-mcp/google-api.js'],['AILP/front/public/google-measurement.js','VPS/src/mcp/google-api.js'],['AILP/supabase/functions/ailp-mcp/google-session.js','VPS/src/mcp/google-session.js'],['AILP/supabase/functions/ailp-mcp/core.js','VPS/src/mcp/core.js']]
await mkdir(new URL('VPS/src/mcp/',root),{recursive:true})
for(const [from,to] of files){if(process.argv.includes('--check')){if(await readFile(new URL(from,root),'utf8')!==await readFile(new URL(to,root),'utf8'))throw new Error('Shared module drift: '+to)}else await copyFile(new URL(from,root),new URL(to,root))}
