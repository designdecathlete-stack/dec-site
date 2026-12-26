import {googleApi,ensureResources,streams,prepare,publish,verifyGa4} from '../mcp/google-api.js'
import {googleToken} from '../mcp/google-session.js'
import {writeJobStep} from '../logging/job-log.js'
const mappings={cta:['ailp_cta_click'],line:['ailp_line_click'],reservation:['ailp_reservation_click'],scroll_25:['ailp_scroll_25'],scroll_50:['ailp_scroll_50'],scroll_75:['ailp_scroll_75'],scroll_90:['ailp_scroll_90']}
export async function runMcpGoogle({config,supabase,job}){
 if(config.dryRun)throw new Error('DRY_RUN: Google settings were not changed')
 const checked=async q=>{const r=await q;if(r.error)throw new Error('Google operation database write failed');return r.data}
 const user=job.payload.mcp_user_id,args=job.payload.args,action=job.payload.mcp_google_action
 if(user!==job.requested_by||!await checked(supabase.rpc('mcp_has_permission',{p_user:user,p_lp:job.lp_project_id,p_permission:'google'})))throw new Error('MCP Google permission is no longer valid')
 const receipt=await checked(supabase.from('mcp_command_receipts').select('result').eq('user_id',user).contains('result',{job_id:job.id}).limit(1))
 if(!receipt.length)throw new Error('MCP command receipt is missing')
 const lp=await checked(supabase.from('lp_projects').select('id,name,folder_path,public_url').eq('id',job.lp_project_id).eq('status','active').single())
 const api=googleApi(await googleToken(supabase,user));let chain=Promise.resolve(),n=0
 const say=summary=>{const step='mcp_google_'+(++n);chain=chain.then(()=>writeJobStep(supabase,job.id,step,{summary,status:'running'}))}
 const save=async r=>checked(supabase.from('lp_analytics_settings').upsert({lp_project_id:lp.id,ga4_property_id:r.property.replace('properties/',''),ga4_measurement_id:r.measurement,gtm_container_id:r.container.publicId,ga4_page_path:new URL(lp.public_url).pathname,is_active:true,event_mappings:mappings},{onConflict:'lp_project_id'}))
 try{
  let result
  if(action==='google_create'){
   result=await ensureResources(api,{gaAccount:args.ga_account,gtmAccount:args.gtm_account,lpId:lp.id,name:lp.name,pageUrl:lp.public_url},say)
   await save(result);result={property:result.property,measurement:result.measurement,container:result.container.path,gtm_id:result.container.publicId,settings_saved:true,measurement_verified:false}
  }else if(action==='google_prepare'){
   const stream=(await streams(api,args.property)).find(s=>s.name===args.stream)
   if(!stream)throw new Error('Selected GA4 stream is unavailable')
   const container=await api(args.container)
   if(!container.usageContext?.includes('web'))throw new Error('Select a web GTM container')
   say('GA4 Data APIへの実接続を確認中')
   const report=await verifyGa4(api,args.property,lp.public_url)
   const existing=await checked(supabase.from('mcp_google_plans').select('*').eq('user_id',user).eq('lp_id',lp.id).eq('status','prepared').order('created_at',{ascending:false}).limit(1))
   let plan=existing.find(p=>p.plan.property===args.property&&p.plan.container.path===args.container&&p.plan.measurement===stream.webStreamData.measurementId&&p.plan.reservation_url===(args.reservation_url||''))
   if(!plan){
    const prepared=await prepare(api,{container,measurement:stream.webStreamData.measurementId,pageUrl:lp.public_url,reservation:args.reservation_url||'',lpId:lp.id},say,async()=>{})
    prepared.property=args.property;prepared.reservation_url=args.reservation_url||'';prepared.ga4Sessions=Number(report.rows?.[0]?.metricValues?.[0]?.value||0)
    plan=await checked(supabase.from('mcp_google_plans').insert({user_id:user,lp_id:lp.id,job_id:job.id,plan:prepared}).select('*').single())
   }
   await save(plan.plan);result={plan_id:plan.id,events:plan.plan.events,version:plan.plan.version.containerVersionId,status:plan.status,requires_publish_confirmation:true}
  }else if(action==='google_publish'){
   const p=await checked(supabase.from('mcp_google_plans').select('*').eq('id',args.plan_id).eq('user_id',user).eq('lp_id',lp.id).single())
   const live=await api(p.plan.container.path+'/versions:live').catch(e=>{if(/^404/.test(e.message))return null;throw e})
   if(live?.containerVersionId!==p.plan.version.containerVersionId){say('確認済みGTMバージョンを公開中');await publish(api,p.plan)}
   await checked(supabase.from('mcp_google_plans').update({status:'published',published_at:new Date().toISOString()}).eq('id',p.id))
   result={plan_id:p.id,status:'published',gtm_id:p.plan.container.publicId,events:p.plan.events,lp_installed:false}
  }else throw new Error('Unknown MCP Google action')
  await chain;await checked(supabase.from('lp_jobs').update({result_summary:JSON.stringify(result)}).eq('id',job.id));await writeJobStep(supabase,job.id,'mcp_google_ready',{summary:JSON.stringify(result),status:'succeeded'})
 }catch(error){await chain;throw error}
}
