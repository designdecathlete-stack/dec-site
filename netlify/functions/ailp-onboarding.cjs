exports.handler=async(event)=>{
 if(event.httpMethod!=='POST')return {statusCode:405,body:'Method not allowed'}
 try{
  const base=String(process.env.AILP_VPS_API_URL||process.env.VPS_API_URL||'').replace(/\/$/,'')
  if(!base)throw new Error('VPS APIが未設定です。')
  const upstream=await fetch(base+'/api/onboarding',{method:'POST',headers:{'content-type':'application/json','x-ailp-vps-token':process.env.AILP_VPS_API_TOKEN||process.env.VPS_API_TOKEN||''},body:event.body,signal:AbortSignal.timeout(25000)})
  return {statusCode:upstream.status,headers:{'content-type':'application/json'},body:await upstream.text()}
 }catch(e){return {statusCode:500,body:JSON.stringify({ok:false,error:e.message})}}
}
