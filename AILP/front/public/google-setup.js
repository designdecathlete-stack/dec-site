import * as google from './google-measurement.js'
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export async function mount(root,{supabase,lpId,isAdmin}){
 if(!isAdmin){root.textContent='管理者のみ利用できます。';return}
 const checked=async q=>{const r=await q;if(r.error)throw r.error;return r.data}
 const lp=await checked(supabase.from('lp_projects').select('*').eq('id',lpId).single())
 const user=(await supabase.auth.getSession()).data.session?.user
 const saved=JSON.parse(sessionStorage.getItem('ailp-google-plan-'+lpId)||'null')
 const state={busy:false,api:null,options:null,streams:[],plan:saved?.owner===user?.id?saved.plan:null,progress:'',error:'',workspace:null,preview:'',published:false}
 const planKey='ailp-google-plan-'+lpId
 const say=text=>{state.progress=text;const el=root.querySelector('[data-progress]');if(el)el.textContent=text}
 const options=(items,value,label)=>'<option value="">選択してください</option>'+items.map(x=>`<option value="${escape(value(x))}">${escape(label(x))}</option>`).join('')
 function render(){
  root.innerHTML=`<h1>GA4・GTM 自動設定</h1><p>${escape(lp.name)} ／ <code>${escape(new URL(lp.public_url).pathname)}</code></p><p>① Google接続 → ② GA4・GTM選択 → ③ 計測を自動設定 → ④ 確認・公開</p><section class="panel section-card"><h2>① Googleと接続</h2><p>GA4の参照と、GTMの編集・バージョン作成・公開を許可します。設定先の編集・公開権限を持つアカウントで接続してください。</p><button class="primary" data-do="connect" ${state.busy?'disabled':''}>Googleと接続</button> <button class="secondary" data-do="load" ${state.busy?'disabled':''}>接続を確認・候補を取得</button></section>
  ${state.options?`<section class="panel section-card"><h2>② 使用するGA4・GTMを選択</h2><div class="ga4-field-list"><label>GA4プロパティ<select data-property ${state.busy?'disabled':''}>${options(state.options.properties,x=>x.property,x=>x.accountName+' / '+x.displayName)}</select></label><label>ウェブデータストリーム<select data-stream ${state.busy?'disabled':''}><option>先にGA4プロパティを選択してください</option></select></label><label>GTMコンテナ<select data-container ${state.busy?'disabled':''}>${options(state.options.containers,x=>x.path,x=>x.accountName+' / '+x.name+'（'+x.publicId+'）')}</select></label><label>予約先URL（予約クリックを計測する場合）<input data-reservation type="url" placeholder="https://予約サイト/店舗のページ"></label><p>登録済みのホスト・パスだけを計測します。他のLPや既存タグは自動で上書きしません。LINEと25/50/75/90％スクロールは自動設定します。</p><button class="primary" data-do="prepare" ${state.busy||state.plan?'disabled':''}>③ 計測を自動設定</button></div></section>`:''}
  ${state.plan?`<section class="panel section-card"><h2>④ 設定結果を確認して公開</h2><ul><li>対象：${escape(state.plan.pageUrl)}</li><li>GA4：${escape(state.plan.measurement)} ／ 読み取り接続確認済み（直近7日 ${escape(state.plan.ga4Sessions??0)} セッション）</li><li>GTM：${escape(state.plan.container.name)}（${escape(state.plan.container.publicId)}）</li><li>作成イベント：${escape(state.plan.events.join('、'))}</li></ul><p><a target="_blank" rel="noopener" href="${escape(state.plan.workspace.tagManagerUrl||'https://tagmanager.google.com/')}">GTMで設定・プレビューを確認</a></p><p>GTMが未設置の場合は「LPにGTMコードを設置」でプレビューを作成します。別のGTMがある場合は停止します。</p><button class="secondary" data-do="install" ${state.busy?'disabled':''}>LPにGTMコードを設置（プレビュー）</button> ${state.preview?`<a href="${escape(state.preview)}" target="_blank" rel="noopener">LPプレビューを開く</a>`:''}<p>LPコードの公開は「修正実行」から行ってください。GTM設定の公開とLPの公開は別です。既に選択したGTMが設置されていればLP変更は不要です。</p><label><input type="checkbox" data-confirm ${state.busy?'disabled':''}> 対象コンテナと計測内容を確認しました。選択したバージョンをGTMに公開します。</label><button class="primary" data-do="publish" disabled>${state.published?'GTM公開済み':'GTM設定を公開'}</button> <button class="secondary" data-do="execution">修正実行・LP公開へ</button></section>`:''}
  <section class="panel section-card"><h2>処理状況</h2><p data-progress role="status" style="white-space:pre-wrap">${escape(state.progress||'Googleと接続してください。')}</p><p role="alert" style="white-space:pre-wrap;color:#b42318">${escape(state.error)}</p>${state.workspace?`<a href="${escape(state.workspace.tagManagerUrl||'https://tagmanager.google.com/')}" target="_blank" rel="noopener">作成中のGTMワークスペースを確認</a>`:''}</section>`
  root.querySelectorAll('[data-do]').forEach(b=>b.onclick=()=>act(b.dataset.do))
  root.querySelector('[data-property]')?.addEventListener('change',async e=>{try{state.streams=await google.streams(state.api,e.target.value);root.querySelector('[data-stream]').innerHTML=options(state.streams,x=>x.name,x=>x.displayName+'（'+x.webStreamData.measurementId+'）')}catch(err){say(google.friendlyError(err))}})
  root.querySelector('[data-confirm]')?.addEventListener('change',e=>{root.querySelector('[data-do="publish"]').disabled=!e.target.checked||state.busy||state.published})
 }
 async function api(){const session=(await supabase.auth.getSession()).data.session;if(!session?.provider_token)throw new Error('Google接続が必要です。「Googleと接続」を押してください。');const owner=sessionStorage.getItem('ailp-google-owner');if(owner&&owner!==session.user.id)throw new Error('Google接続前とログインユーザーが異なります。元のアカウントでログインし直してください。');return google.googleApi(session.provider_token)}
 async function saveSettings(plan){const row=await checked(supabase.from('lp_analytics_settings').select('*').eq('lp_project_id',lpId).maybeSingle());await checked(supabase.from('lp_analytics_settings').upsert({...row,lp_project_id:lpId,ga4_property_id:plan.property.replace('properties/',''),ga4_measurement_id:plan.measurement,gtm_container_id:plan.container.publicId,ga4_page_path:new URL(lp.public_url).pathname,is_active:true,event_mappings:{cta:['ailp_cta_click'],line:['ailp_line_click'],reservation:['ailp_reservation_click'],scroll_25:['ailp_scroll_25'],scroll_50:['ailp_scroll_50'],scroll_75:['ailp_scroll_75'],scroll_90:['ailp_scroll_90']}},{onConflict:'lp_project_id'}))}
 async function act(action){
  if(state.busy)return
  if(action==='execution'){location.hash='execution';return}
  let chosen
  if(action==='prepare'){const property=root.querySelector('[data-property]').value,stream=state.streams.find(s=>s.name===root.querySelector('[data-stream]').value),container=state.options.containers.find(c=>c.path===root.querySelector('[data-container]').value);if(!property||!stream||!container||!stream.name.startsWith(property+'/')){say('GA4プロパティ・ストリーム・GTMを選択してください。');return}chosen={property,stream,container,reservation:root.querySelector('[data-reservation]').value.trim()}}
  state.busy=true;state.error='';render()
  try{
   if(action==='connect'){sessionStorage.setItem('ailp-google-lp',lpId);sessionStorage.setItem('ailp-google-owner',user.id);sessionStorage.setItem('ailp-google-return','1');const {error}=await supabase.auth.signInWithOAuth({provider:'google',options:{scopes:google.SCOPES.join(' '),redirectTo:location.origin+location.pathname,queryParams:{prompt:'consent',include_granted_scopes:'true'}}});if(error)throw error;return}
   state.api=await api()
   if(action==='load'){say('Google接続・権限を確認し、GA4・GTMの候補を取得しています…');state.options=await google.choices(state.api);say('候補を取得しました。使用するGA4・GTMを選択してください。')}
   if(action==='prepare'){
    say('GA4 Data APIの読み取り接続を確認中…');const report=await google.verifyGa4(state.api,chosen.property,lp.public_url);
    state.plan=await google.prepare(state.api,{container:chosen.container,measurement:chosen.stream.webStreamData.measurementId,pageUrl:lp.public_url,reservation:chosen.reservation,lpId},say,async workspace=>{state.workspace=workspace})
    state.plan.ga4Sessions=Number(report.rows?.[0]?.metricValues?.[0]?.value||0);state.plan.property=chosen.property;sessionStorage.setItem(planKey,JSON.stringify({owner:user.id,plan:state.plan}));await saveSettings(state.plan);say('自動設定が完了しました。まだ公開していません。GTMのプレビューで確認してください。')
   }
   if(action==='install'){
    const active=await checked(supabase.from('lp_jobs').select('id,status').eq('lp_project_id',lpId).in('status',['queued','running']).in('job_type',['apply_to_draft','publish_version']).limit(1));if(active.length)throw new Error('LPの作成・公開処理が実行中です。「修正実行」で完了を確認してください。');
    say('GTMコードの設置用プレビューを準備しています…');const job=await checked(supabase.from('lp_jobs').insert({lp_project_id:lpId,job_type:'apply_to_draft',payload:{gtm_install:state.plan.container.publicId},status:'queued'}).select('id').single())
    for(let n=0;n<100;n++){const current=await checked(supabase.from('lp_jobs').select('*').eq('id',job.id).single());if(current.status==='failed')throw new Error(current.error_message||'LPコードの設置に失敗しました。');if(current.status==='succeeded'){state.preview=current.preview_url;say('GTM設置プレビューを作成しました。「修正実行」から内容を確認してLPを公開してください。');break}say('GTM設置：'+(current.status==='queued'?'実行待ち':'処理中')+' ／ '+n*3+'秒');await new Promise(r=>setTimeout(r,3000));if(n===99)throw new Error('処理は継続中です。「修正実行」で確認してください。')}
   }
   if(action==='publish'){say('他の変更との競合を確認し、GTM設定を公開しています…');await google.publish(state.api,state.plan);state.published=true;sessionStorage.removeItem(planKey);say('GTM公開済み。対象LPでクリック・スクロールを操作し、GA4 DebugViewで受信を確認してください。LPにGTMコードが未設置の場合はLPの公開も必要です。')}
  }catch(err){state.error=google.friendlyError(err)}finally{state.busy=false;render()}
 }
 render()
}
