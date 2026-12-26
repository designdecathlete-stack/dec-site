const GTM='https://tagmanager.googleapis.com/tagmanager/v2/'
const ADMIN='https://analyticsadmin.googleapis.com/v1beta/'
export const SCOPES=['https://www.googleapis.com/auth/analytics.readonly','https://www.googleapis.com/auth/analytics.edit','https://www.googleapis.com/auth/tagmanager.edit.containers','https://www.googleapis.com/auth/tagmanager.edit.containerversions','https://www.googleapis.com/auth/tagmanager.publish']
export const parameter=(key,value,type='template')=>({key,value:String(value),type})
export function eventTag(name,measurement,triggerId,variables){return {name,type:'gaawe',parameter:[parameter('measurementIdOverride',measurement),parameter('eventName',name.split(' / ').pop()),{type:'list',key:'eventSettingsTable',list:Object.entries(variables).map(([key,value])=>({type:'map',map:[parameter('parameter',key),parameter('parameterValue',value)]}))}],firingTriggerId:[triggerId],tagFiringOption:'oncePerEvent'}}
export function trackerCode(pageUrl,reservation){
 const url=new URL(pageUrl);if(url.protocol!=='https:')throw new Error('公開URLはHTTPSで指定してください。')
 if(reservation&&!/^https?:$/.test(new URL(reservation).protocol))throw new Error('予約先URLを確認してください。')
 const config=JSON.stringify({host:url.hostname,path:url.pathname,reservation:reservation||''}).replace(/</g,'\\u003c')
 return '<script>(function(){var c='+config+';if(location.hostname!==c.host||location.pathname!==c.path||window.__ailpTrackingInstalled)return;window.__ailpTrackingInstalled=true;window.dataLayer=window.dataLayer||[];function send(e,extra){var d={event:e,ailp_page_path:location.pathname,ailp_click_url:"",ailp_click_text:"",ailp_scroll_percent:null};for(var k in extra)d[k]=extra[k];window.dataLayer.push(d)}document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a[href]");if(!a)return;var u;try{u=new URL(a.href)}catch(x){return}var extra={ailp_click_url:u.href,ailp_click_text:(a.textContent||"").trim().slice(0,100)};if(u.hostname==="line.me"||u.hostname==="lin.ee")send("ailp_line_click",extra);if(c.reservation&&u.href.indexOf(c.reservation)===0)send("ailp_reservation_click",extra)});var done={},pending=false;function check(){pending=false;var h=Math.max(document.documentElement.scrollHeight,document.body?document.body.scrollHeight:0),p=h?100*(window.scrollY+window.innerHeight)/h:0;[25,50,75,90].forEach(function(n){if(p>=n&&!done[n]){done[n]=true;send("ailp_scroll_"+n,{ailp_scroll_percent:n})}})}window.addEventListener("scroll",function(){if(!pending){pending=true;window.requestAnimationFrame(check)}},{passive:true});window.addEventListener("load",check);if(document.readyState==="complete")check()})();</script>'
}
export function friendlyError(error){const text=error.message||String(error);if(/401|UNAUTHENTICATED/i.test(text))return 'Google接続の期限が切れました。「Googleと接続」を押してください。';if(/403|PERMISSION_DENIED|insufficient/i.test(text))return '権限が不足しています。選択したGTMの編集・公開権限と、Google認証での許可を確認してください。詳細：'+text;if(/429|quota/i.test(text))return 'Google APIの上限に達しました。少し待ってから再実行してください。作成済みワークスペースは保持しています。';return text}
export function googleApi(token,progress=()=>{}){
 let last=0
 return async function api(path,{method='GET',body,base=GTM}={}){
  if(base===GTM){const delay=4200-(Date.now()-last);if(delay>0)await new Promise(r=>setTimeout(r,delay));last=Date.now()}
  const r=await fetch(base+path,{method,headers:{authorization:'Bearer '+token,'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(30000)})
  const data=await r.json();if(!r.ok)throw new Error(r.status+' '+(data.error?.message||'Google API error'));return data
 }
}
export async function listAll(api,path,key,options={}){let page='',out=[];do{const r=await api(path+(path.includes('?')?'&':'?')+(page?'pageToken='+encodeURIComponent(page):''),options);out.push(...(r[key]||[]));page=r.nextPageToken||''}while(page);return out}
export async function choices(api){
 const accounts=await listAll(api,'accountSummaries','accountSummaries',{base:ADMIN});const properties=accounts.flatMap(a=>(a.propertySummaries||[]).map(p=>({...p,accountName:a.displayName})))
 const gtmAccounts=await listAll(api,'accounts','account');const containers=[];for(const a of gtmAccounts){const rows=await listAll(api,a.path+'/containers','container');containers.push(...rows.filter(c=>c.usageContext?.includes('web')).map(c=>({...c,accountName:a.name})))}return {properties,containers,accounts,gtmAccounts}
}
export async function streams(api,property){if(!/^properties\/\d+$/.test(property))throw new Error('Propertyを選択してください。');return (await listAll(api,property+'/dataStreams','dataStreams',{base:ADMIN})).filter(s=>s.webStreamData?.measurementId)}
export async function prepare(api,{container,measurement,pageUrl,reservation,lpId},progress,onWorkspace){
 if(!/^accounts\/\d+\/containers\/\d+$/.test(container.path))throw new Error('GTMを選択してください。');if(!/^G-[A-Z0-9]+$/.test(measurement))throw new Error('測定IDを確認してください。')
 const url=new URL(pageUrl),prefix='AILP '+lpId+' / ',owner='AILP managed '+lpId
 progress('公開中のGTM設定を確認中…')
 let live=null;try{live=await api(container.path+'/versions:live')}catch(e){if(!/^404/.test(e.message))throw e}
 const existing=live?.tag||[]
 const disjoint=t=>{const ids=t.firingTriggerId||[];return ids.length>0&&ids.every(id=>{const trigger=live?.trigger?.find(x=>x.triggerId===id);return trigger?.filter?.some(f=>f.type==='equals'&&f.parameter?.find(p=>p.key==='arg0')?.value==='{{Page Path}}'&&f.parameter?.find(p=>p.key==='arg1')?.value!==url.pathname)})}
 const conflicts=existing.filter(t=>!disjoint(t)&&!t.notes?.startsWith(owner)&&t.type==='gaawe'&&t.parameter?.some(p=>p.key==='eventName'&&/^ailp_(line_click|reservation_click|scroll_(25|50|75|90))$/.test(p.value)))
 if(conflicts.length)throw new Error('既存の計測タグと重複する可能性があります：'+conflicts.map(t=>t.name).join('、')+'。既存設定を確認してください。自動で上書きしません。')
 if(existing.some(t=>t.notes?.startsWith(owner)))throw new Error('このLPの自動設定は既に公開済みです。再設定は既存ワークスペースを確認してください。')
 const workspaceName='AILP '+url.pathname.replace(/[^a-zA-Z0-9_-]+/g,'-').replace(/^-|-$/g,'')+' '+new Date().toISOString().replace(/[^0-9]/g,'').slice(0,14)
 const workspace=await api(container.path+'/workspaces',{method:'POST',body:{name:workspaceName,description:owner}});await onWorkspace(workspace)
 const post=async(resource,body)=>api(workspace.path+'/'+resource,{method:'POST',body:{...body,notes:owner}})
 const condition=(type,a,b)=>({type,parameter:[parameter('arg0',a),parameter('arg1',b)]})
 const pageFilter=[condition('equals','{{Page Hostname}}',url.hostname),condition('equals','{{Page Path}}',url.pathname)]
 progress('対象LPに限定するトリガーを作成中…')
 await api(workspace.path+'/built_in_variables?type=pageHostname&type=pagePath',{method:'POST'})
 const trigger=await post('triggers',{name:prefix+'LP表示',type:'pageview',filter:pageFilter})
 const baseExists=existing.some(t=>!disjoint(t)&&['googtag','gaawc'].includes(t.type)&&t.parameter?.some(p=>['tagId','measurementId'].includes(p.key)&&p.value===measurement))
 if(!baseExists)await post('tags',{name:prefix+'Googleタグ',type:'googtag',parameter:[parameter('tagId',measurement)],firingTriggerId:[trigger.triggerId],tagFiringOption:'oncePerEvent'})
 progress('クリック・スクロール計測コードを作成中…')
 await post('tags',{name:prefix+'行動計測',type:'html',parameter:[parameter('html',trackerCode(pageUrl,reservation)),parameter('supportDocumentWrite','false','boolean')],firingTriggerId:[trigger.triggerId],tagFiringOption:'oncePerLoad'})
 const names=['page_path','click_url','click_text','scroll_percent'];const vars={}
 for(const name of names){progress('イベント変数を作成中：'+name);const v=await post('variables',{name:prefix+name,type:'v',parameter:[parameter('name','ailp_'+name),parameter('dataLayerVersion','2','integer')]});vars[name]='{{'+v.name+'}}'}
 const events=['ailp_line_click',...(reservation?['ailp_reservation_click']:[]),...[25,50,75,90].map(n=>'ailp_scroll_'+n)]
 for(const name of events){progress('イベントタグを作成中：'+name);const t=await post('triggers',{name:prefix+name,type:'customEvent',customEventFilter:[condition('equals','{{_event}}',name)],filter:pageFilter});const tag=eventTag(prefix+name,measurement,t.triggerId,vars);await post('tags',tag)}
 progress('Googleによる設定エラーの確認・バージョン作成中…')
 const version=await api(workspace.path+':create_version',{method:'POST',body:{name:prefix+'計測設定',notes:owner}})
 if(version.compilerError||version.syncStatus?.syncError||version.syncStatus?.mergeConflict?.length||!version.containerVersion?.path)throw new Error('設定の検証・同期でエラーが発生しました。GTMワークスペースを確認してください。')
 return {version:version.containerVersion,baseline:live?.fingerprint||null,baselineId:live?.containerVersionId||null,container,measurement,pageUrl,events,workspace,lpId}
}
export async function publish(api,plan){
 if(!plan.version.path.startsWith(plan.container.path+'/versions/'))throw new Error('公開先コンテナが一致しません。')
 let live=null;try{live=await api(plan.container.path+'/versions:live')}catch(e){if(!/^404/.test(e.message))throw e}
 if((live?.fingerprint||null)!==plan.baseline||(live?.containerVersionId||null)!==plan.baselineId)throw new Error('準備後に公開設定が変更されました。ほかの変更を上書きしないため公開を停止しました。GTMで差分を確認してください。')
 const result=await api(plan.version.path+':publish?fingerprint='+encodeURIComponent(plan.version.fingerprint),{method:'POST'})
 if(result.compilerError)throw new Error('GTMのコンパイルエラーで公開できませんでした。')
 const verified=await api(plan.container.path+'/versions:live');if(verified.containerVersionId!==plan.version.containerVersionId)throw new Error('公開結果を確認できませんでした。GTMを確認してください。');return verified
}

export async function verifyGa4(api,property,pageUrl){
 const url=new URL(pageUrl);return api(property+':runReport',{method:'POST',base:'https://analyticsdata.googleapis.com/v1beta/',body:{dateRanges:[{startDate:'7daysAgo',endDate:'yesterday'}],metrics:[{name:'sessions'},{name:'eventCount'}],dimensionFilter:{andGroup:{expressions:[{filter:{fieldName:'hostName',stringFilter:{matchType:'EXACT',value:url.hostname}}},{filter:{fieldName:'pagePath',stringFilter:{matchType:'EXACT',value:url.pathname}}}]}}}})
}

export async function ensureResources(api,{gaAccount,gtmAccount,lpId,name,pageUrl},progress=()=>{}){
 if(!/^accounts\/\d+$/.test(gaAccount)||!/^accounts\/\d+$/.test(gtmAccount))throw new Error('GA4・GTMの作成先アカウントを選択してください。')
 const url=new URL(pageUrl);if(url.protocol!=='https:')throw new Error('公開URLを確認してください。')
 const displayName=(name.slice(0,65)+' ['+lpId+']').slice(0,100)
 progress('既存のGA4プロパティを確認中…')
 const props=await listAll(api,'properties?filter='+encodeURIComponent('parent:'+gaAccount),'properties',{base:ADMIN})
 let property=props.find(p=>p.displayName===displayName)
 if(!property){progress('GA4プロパティを作成中…');property=await api('properties',{method:'POST',base:ADMIN,body:{parent:gaAccount,displayName,timeZone:'Asia/Tokyo',currencyCode:'JPY'}})}
 progress('ウェブデータストリームを確認中…')
 const dataStreams=await streams(api,property.name)
 let stream=dataStreams.find(s=>s.webStreamData.defaultUri===url.href)
 if(!stream){progress('ウェブデータストリームを作成中…');stream=await api(property.name+'/dataStreams',{method:'POST',base:ADMIN,body:{type:'WEB_DATA_STREAM',displayName:(name+' WEB').slice(0,100),webStreamData:{defaultUri:url.href}}})}
 progress('GTMコンテナを確認中…')
 const containers=await listAll(api,gtmAccount+'/containers','container')
 let container=containers.find(c=>c.name===displayName&&c.usageContext?.includes('web'))
 if(!container){progress('GTMコンテナを作成中…');container=await api(gtmAccount+'/containers',{method:'POST',body:{name:displayName,usageContext:['web'],domainName:[url.hostname],notes:'AILP managed '+lpId}})}
 return {property:property.name,measurement:stream.webStreamData.measurementId,container,stream}
}
