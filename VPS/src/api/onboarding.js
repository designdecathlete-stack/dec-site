import { randomUUID } from 'node:crypto'
import {checkZip} from './lp-upload.js'
import {writeFile,mkdir,readFile} from 'node:fs/promises'
import {join} from 'node:path'
export async function onboardingRequest({body,supabase,config}) {
 const {data:auth,error}=await supabase.auth.getUser(body.access_token||'')
 if(error||!auth.user)throw new Error('ログインし直してください。')
 const roles=await supabase.from('user_roles').select('role').eq('user_id',auth.user.id)
 if(!roles.data?.some(r=>r.role==='admin'))throw new Error('管理者のみ利用できます。')
 if(body.action==='info')return {service_email:await serviceEmail()}
 const p=body.payload||{}
 if(body.action==='settings'){
  if(!p.lp_id)throw new Error('LPを選択してください。')
  if(p.property_id&&!/^\d+$/.test(p.property_id))throw new Error('Property IDは数字です。')
  if(p.measurement_id&&!/^G-[A-Z0-9]+$/.test(p.measurement_id))throw new Error('測定IDはG-から始まります。')
  if(p.gtm_id&&!/^GTM-[A-Z0-9]+$/.test(p.gtm_id))throw new Error('Container IDはGTM-から始まります。')
  const row=await supabase.from('lp_projects').select('folder_path').eq('id',p.lp_id).single();if(row.error)throw row.error
  const result=await supabase.from('lp_analytics_settings').upsert({lp_project_id:p.lp_id,ga4_property_id:p.property_id||null,ga4_measurement_id:p.measurement_id||null,gtm_container_id:p.gtm_id||null,ga4_page_path:`/${row.data.folder_path}/`,is_active:Boolean(p.property_id),event_mappings:{cta:['ailp_cta_click'],line:['ailp_line_click'],reservation:['ailp_reservation_click'],scroll_25:['ailp_scroll_25'],scroll_50:['ailp_scroll_50'],scroll_75:['ailp_scroll_75'],scroll_90:['ailp_scroll_90']}},{onConflict:'lp_project_id'})
  if(result.error)throw result.error
  return {ok:true}
 }
 if(body.action!=='create')throw new Error('不明な操作です。')
 if(!String(p.name||'').trim()||! /^[a-z][a-z0-9-]{1,49}$/.test(p.slug||''))throw new Error('名前と英小文字・数字・ハイフンのURL名を入力してください。')
 if(p.source!=='sample'&&p.source!=='zip')throw new Error('LPの作成方法を選択してください。')
 if(p.source==='zip')checkZip(p.zip)
 const client=await supabase.from('clients').insert({name:p.name.trim(),slug:p.slug,notes:JSON.stringify({contact:p.contact||'',email:p.email||'',onboarding:true})}).select('id').single();if(client.error)throw client.error
 const folder=`${p.slug}/lp1`
 const lp=await supabase.from('lp_projects').insert({client_id:client.data.id,name:`${p.name} LP1`,slug:'lp1',folder_path:folder,public_url:`https://dec-site.netlify.app/${folder}/`,ga4_page_path:`/${folder}/`,status:'active',lp_number:1,is_primary:true,creation_method:p.source==='zip'?'import':'template'}).select('id').single()
 if(lp.error){await supabase.from('clients').delete().eq('id',client.data.id);throw lp.error}
 const jobId=randomUUID()
 const dir=join(config.workspaceRoot,'onboarding');await mkdir(dir,{recursive:true});await writeFile(join(dir,jobId+'.json'),JSON.stringify({source:p.source,zip:p.zip||'',name:p.name}))
 const result=await supabase.from('lp_jobs').insert({id:jobId,lp_project_id:lp.data.id,job_type:'apply_to_draft',payload:{onboarding:true,source:p.source,client_name:p.name},status:'queued'}).select('*').single()
 if(result.error)throw result.error
 return {job:result.data,lp_project_id:lp.data.id,client_id:client.data.id}
}
async function serviceEmail(){
 if(process.env.GA4_SERVICE_ACCOUNT_EMAIL)return process.env.GA4_SERVICE_ACCOUNT_EMAIL
 for(const key of ['GOOGLE_SERVICE_ACCOUNT_JSON','GA4_SERVICE_ACCOUNT_JSON','GOOGLE_APPLICATION_CREDENTIALS']){
  const value=process.env[key];if(!value)continue
  try{return JSON.parse(value.startsWith('{')?value:await readFile(value,'utf8')).client_email||''}catch{}
 }
 return ''
}
