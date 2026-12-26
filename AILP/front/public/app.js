const onboardingState={busy:false,message:'',error:'',step:1,lpId:'',serviceEmail:'',values:{},zipFile:null,zipMessage:'',zipError:false}
const AILP_UI_BUILD_STAMP='2026-09-27T11:25:00Z'
const lps = [
  { name:'eyebee 岡山黒石店｜まつげパーマ', client:'株式会社eyebee', score:86, state:'公開中', phase:'改善・検証', owner:'山田', update:'今日 10:15', cv:'4.8%' },
  { name:'eyebee 岡山黒石店｜眉毛スタイリング', client:'株式会社eyebee', score:78, state:'公開中', phase:'分析・改善', owner:'山田', update:'昨日 15:40', cv:'3.9%' },
  { name:'eyebee 岡山黒石店｜初回限定キャンペーン', client:'株式会社eyebee', score:69, state:'レビュー中', phase:'クリエイティブ制作', owner:'佐藤', update:'5/21 11:20', cv:'2.8%' },
  { name:'eyebee 岡山黒石店｜メンズ眉毛', client:'株式会社eyebee', score:62, state:'改善待ち', phase:'仮説・改善提案', owner:'山田', update:'5/20 18:10', cv:'2.4%' },
  { name:'chacha 給井町店｜脱毛LP', client:'株式会社chacha', score:72, state:'レビュー中', phase:'クリエイティブ制作', owner:'佐藤', update:'昨日 17:20', cv:'3.2%' },
  { name:'Resole 田町店｜リニューアル', client:'株式会社Resole', score:56, state:'改善待ち', phase:'仮説・改善提案', owner:'田中', update:'5/20 09:40', cv:'2.1%' },
  { name:'Bianca 銀座店｜新規集客', client:'株式会社Bianca', score:91, state:'公開中', phase:'分析・改善', owner:'鈴木', update:'5/19 16:30', cv:'5.4%' },
  { name:'Libre 所沢店｜眉毛スタイリング', client:'株式会社Libre', score:43, state:'要確認', phase:'LP初稿作成', owner:'山田', update:'5/18 12:10', cv:'1.6%' },
];
var reportMonth='2025年5月';
var reportMonths=['2025年5月','2025年4月','2025年3月','2025年2月','2025年1月','2024年12月'];
var funnelChannel='all';
var detailTab='overview';
var comparisonChannel='all';
var compareVersion='v2.3';
var analysisPeriod='公開後30日';
var improvementStage='proposal';
var focStage='request';
var structureStage='proposal';
var writingStage='proposal';
var generalStage='request';
var analysisChannel='all';
var gtmContainerId='GTM-XXXXXXX';
var initialPhase=1;
let page = location.hash.replace('#','') || 'lps'; let selected = lps[0];
const pageEl=document.querySelector('#page'), crumb=document.querySelector('#crumb'), toast=document.querySelector('#toast');
const scoreClass=s=>s>=80?'good':s>=60?'warn':'danger'; const statusClass=s=>s==='公開中'?'live':s==='レビュー中'?'review':'draft';
function notice(text){toast.textContent=text;toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),2600)}
function currentAuth(){return window.AILP_AUTH_CONTEXT||{user:null,roles:[],isAdmin:false,supabase:null}}
const dashboardState={loading:false,loaded:false,error:'',rows:[],lpCreationJobs:[],recentJobs:[],analyticsSettings:[],analyticsSettingsLoaded:false}
const customerState={records:{},loading:{},errors:{},saving:{}}
const demoMenus={'initial-production':'ヒアリングの提出・承認方法、制作フェーズの保存方法が未確定です。LPの追加・複製は「LP一覧」で利用できます。','meta-ads':'広告アカウントの接続、対象キャンペーンと費用・成果の集計方法が未確定です。','google-ads':'広告アカウントの接続、対象キャンペーンと費用・成果の集計方法が未確定です。',hq:'店舗階層、閲覧権限と横断集計の要件が未確定です。',production:'制作案件・担当者・期限・進捗の管理方法が未確定です。'}
const ga4AdminState={loading:false,loaded:false,error:'',rows:[],busy:{},configs:{}}
const apiLogState={loading:false,loaded:false,error:'',rows:[]}
const detailState={loading:false,loadedFor:null,error:'',overview:null,metrics:[],analysisResults:[],versions:[],deployments:[],jobs:[],artifacts:[],usageLogs:[],jobSteps:[]}
let detailAutoRefreshTimer=null
let detailAutoRefreshLastAt=0
const userSettingsState={loading:false,loaded:false,error:'',users:[],projects:[],memberships:[]}
const uiState={apiLogLevel:'all',apiLogQuery:'',userSearchQuery:'',selectedAccessUserId:'',newUserRole:'lp_dashboard'}
let selectedLpProjectId=null
let selectedClientId=null
let selectedVersionPreview=null
const proposalDraftEdits={}
function formatIsoDate(date){return date.toISOString().slice(0,10)}
function formatDisplayDate(value){if(!value)return '未取得';const date=new Date(value);return Number.isNaN(date.getTime())?String(value):date.toLocaleString('ja-JP')}
function statusBadge(label,tone){return `<span class="ga4-status-badge ${tone}">${label}</span>`}
function loadingDots(){return '<span class="ailp-loading-dots" aria-hidden="true"><i></i><i></i><i></i></span>'}
function activeDetailText(text,active=false){return `${escapeHtml(text||'')}${active?loadingDots():''}`}
function escapeHtml(value){return String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')}
const defaultLpDescriptions={
  chacha:'錦糸町店の脱毛サービスへの予約を促す集客LP',
  marr:'サロン・ド・ノーブルの来店予約を促す集客LP',
  resole:'Resoleのサービス紹介と来店予約を目的とした集客LP',
  'lifutage-shintokorozawa-lp':'リフテージ新所沢店の来店予約を促す集客LP',
  'biyoshitsu-owner-hokago-lp':'美容室オーナー向け「放課後サロン会議」の参加者募集LP',
  'splender/recruit-lp':'未経験アイリストの採用応募を目的とした採用LP',
}
function lpDescription(row){return String(row?.lp_description||row?.description||defaultLpDescriptions[row?.folder_path]||'このLPの目的は未登録です。').trim()}
function formatCount(value){return new Intl.NumberFormat('ja-JP').format(Number(value||0))}
function dashboardTone(value){if(value==='live'||value==='configured'||value==='succeeded') return 'ok';if(value==='partial'||value==='running'||value==='queued') return 'warn';return 'error'}
function defaultGa4PagePath(folderPath){return folderPath?`/${String(folderPath).replace(/^\/+|\/+$/g,'')}/`:''}
function hasPublicUrl(row){return Boolean(String(row?.public_url||'').trim())}
function publishState(row){
  if(row?.publish_status==='live') return {label:'公開中',tone:'ok',detail:'live flag 管理中',isLive:true,isUrlLive:true}
  if(row?.publish_status==='deployed_without_live_flag') return {label:'公開済み',tone:'warn',detail:'deploy 履歴あり / live flag 未設定',isLive:false,isUrlLive:true}
  if(hasPublicUrl(row)) return {label:'運用URLあり',tone:'warn',detail:'URL は存在するが公開管理未接続',isLive:false,isUrlLive:true}
  return {label:'未公開',tone:'error',detail:'公開URL未設定',isLive:false,isUrlLive:false}
}
function needsDashboardData(targetPage){return ['dashboard','lps','client','detail','analysis','proposals','execution','versions','history','lp-variants','initial-settings','customer-info','alerts','settings'].includes(targetPage)}
function computeHealthScore(row){
  if(!row) return 0
  let score=40
  const publish=publishState(row)
  if(publish.isLive) score+=15
  else if(publish.isUrlLive) score+=8
  if(row.ga4_connection_status==='configured') score+=15
  else if(row.ga4_connection_status==='partial') score+=8
  if(row.latest_sync_status==='succeeded') score+=15
  if(row.latest_analysis_result_id) score+=5
  score+=Math.min(10,Math.round(Number(row.conversion_rate_30d||0)*2))
  return Math.max(0,Math.min(99,score))
}
function phaseLabel(row){
  if(!row) return '未設定'
  const publish=publishState(row)
  if(!publish.isUrlLive) return '公開準備'
  if(!publish.isLive) return '公開管理待ち'
  if(row.latest_analysis_result_id) return '分析・改善'
  if(row.latest_sync_status==='succeeded') return '分析待ち'
  if(row.ga4_connection_status!=='configured') return 'GA4設定'
  return '運用中'
}
function toLegacySelected(row){
  return {
    name: row?.lp_name||selected?.name||'LP',
    client: row?.client_name||selected?.client||'クライアント',
    score: computeHealthScore(row),
    state: row?.publish_status==='live'?'公開中':'未公開',
    phase: phaseLabel(row),
    owner: 'AILP',
    update: row?.latest_sync_finished_at?formatDisplayDate(row.latest_sync_finished_at):'未取得',
    cv: row?.conversion_rate_30d===null||row?.conversion_rate_30d===undefined?'--':`${Number(row.conversion_rate_30d).toFixed(2)}%`,
  }
}
function setSelectedFromRow(row){
  if(!row) return
  if(selectedVersionPreview&&selectedVersionPreview.lpProjectId!==row.lp_project_id) selectedVersionPreview=null
  selectedLpProjectId=row.lp_project_id
  selectedClientId=row.client_id
  selected=toLegacySelected(row)
}
function currentDashboardRows(){return Array.isArray(dashboardState.rows)?dashboardState.rows:[]}
function getSelectedDashboardRow(){
  const rows=currentDashboardRows()
  if(!rows.length) return null
  let row=rows.find(item=>item.lp_project_id===selectedLpProjectId)
  if(!row&&selectedClientId){
    row=rows.find(item=>item.client_id===selectedClientId)
  }
  if(!row){
    row=rows[0]
    setSelectedFromRow(row)
  }
  return row
}
function rowsForClient(clientId){return currentDashboardRows().filter(row=>row.client_id===clientId)}
function getSelectedClientRows(){
  const row=getSelectedDashboardRow()
  const clientId=selectedClientId||row?.client_id||null
  return clientId?rowsForClient(clientId):[]
}
function setSelectedClientFromId(clientId){
  selectedClientId=clientId
  const row=rowsForClient(clientId)[0]
  if(row) setSelectedFromRow(row)
}
function setSelectedLpFromId(lpProjectId){
  selectedLpProjectId=lpProjectId
  const row=currentDashboardRows().find(item=>item.lp_project_id===lpProjectId)
  if(row) setSelectedFromRow(row)
}
function metricWindowDays(){
  if(analysisPeriod==='公開後7日') return 7
  if(analysisPeriod==='公開後90日') return 90
  if(analysisPeriod==='公開後すべて') return null
  return 30
}
function filterMetricsByChannel(metrics){
  if(analysisChannel==='all') return metrics
  return metrics.filter(metric=>{
    const source=String(metric.source_medium||'').toLowerCase()
    if(analysisChannel==='meta') return source.includes('fb')||source.includes('facebook')||source.includes('ig')||source.includes('instagram')||source.includes('meta')
    if(analysisChannel==='google') return source.includes('google')
    if(analysisChannel==='instagram') return source.includes('ig')||source.includes('instagram')
    return true
  })
}
function aggregateMetrics(metrics){
  const grouped=new Map()
  metrics.forEach(metric=>{
    const key=metric.metric_date
    if(!grouped.has(key)){
      grouped.set(key,{metric_date:key,sessions:0,total_users:0,screen_page_views:0,conversions:0,event_count:0,engagement_rate_sum:0,engagement_rate_count:0})
    }
    const row=grouped.get(key)
    row.sessions+=Number(metric.sessions||0)
    row.total_users+=Number(metric.total_users||0)
    row.screen_page_views+=Number(metric.screen_page_views||0)
    row.conversions+=Number(metric.conversions||0)
    row.event_count+=Number(metric.event_count||0)
    if(metric.engagement_rate!==null&&metric.engagement_rate!==undefined){
      row.engagement_rate_sum+=Number(metric.engagement_rate)
      row.engagement_rate_count+=1
    }
  })
  return [...grouped.values()].sort((a,b)=>String(a.metric_date).localeCompare(String(b.metric_date))).map(row=>({
    ...row,
    engagement_rate: row.engagement_rate_count?row.engagement_rate_sum/row.engagement_rate_count:null,
  }))
}
function metricsForActivePeriod(){
  const rows=filterMetricsByChannel(detailState.metrics||[])
  const days=metricWindowDays()
  if(days===null) return rows
  const sorted=[...rows].sort((a,b)=>String(a.metric_date).localeCompare(String(b.metric_date)))
  const latest=sorted[sorted.length-1]?.metric_date
  if(!latest) return rows
  const latestDate=new Date(latest)
  const start=new Date(latestDate)
  start.setDate(start.getDate()-(days-1))
  const startIso=formatIsoDate(start)
  return rows.filter(metric=>metric.metric_date>=startIso&&metric.metric_date<=latest)
}
function analysisTotals(){
  const aggregated=aggregateMetrics(metricsForActivePeriod())
  return aggregated.reduce((sum,row)=>{
    sum.sessions+=row.sessions
    sum.total_users+=row.total_users
    sum.screen_page_views+=row.screen_page_views
    sum.conversions+=row.conversions
    sum.event_count+=row.event_count
    return sum
  },{sessions:0,total_users:0,screen_page_views:0,conversions:0,event_count:0})
}
function averageEngagementRate(metrics){
  let weighted=0
  let sessions=0
  let fallbackSum=0
  let fallbackCount=0
  metrics.forEach(metric=>{
    if(metric.engagement_rate===null||metric.engagement_rate===undefined) return
    const rate=Number(metric.engagement_rate||0)
    const weight=Number(metric.sessions||0)
    if(weight>0){ weighted+=rate*weight; sessions+=weight }
    fallbackSum+=rate
    fallbackCount+=1
  })
  if(sessions>0) return weighted/sessions
  return fallbackCount?fallbackSum/fallbackCount:null
}
function scoreFromThresholds(value,thresholds){
  for(const item of thresholds){ if(value>=item.min) return item.score }
  return 0
}
function standardGa4Scores(metrics=metricsForActivePeriod()){
  const daily=aggregateMetrics(metrics)
  const totals=daily.reduce((sum,row)=>{
    sum.sessions+=row.sessions
    sum.total_users+=row.total_users
    sum.screen_page_views+=row.screen_page_views
    sum.conversions+=row.conversions
    sum.event_count+=row.event_count
    return sum
  },{sessions:0,total_users:0,screen_page_views:0,conversions:0,event_count:0})
  const hasData=totals.sessions>0||totals.total_users>0||totals.screen_page_views>0
  const engagement=averageEngagementRate(metrics)
  const pageDepth=totals.total_users>0?totals.screen_page_views/totals.total_users:(totals.sessions>0?totals.screen_page_views/totals.sessions:0)
  const cvr=totals.sessions>0?totals.conversions/totals.sessions:0
  const interest=hasData?Math.round((scoreFromThresholds(engagement??0,[{min:.6,score:90},{min:.45,score:75},{min:.25,score:55},{min:.1,score:35},{min:.01,score:20}])*0.7)+(scoreFromThresholds(pageDepth,[{min:2,score:90},{min:1.5,score:75},{min:1.2,score:55},{min:1,score:35},{min:.5,score:20}])*0.3)):0
  const read=hasData?scoreFromThresholds(pageDepth,[{min:2.5,score:90},{min:1.8,score:75},{min:1.3,score:60},{min:1,score:40},{min:.5,score:20}]):0
  const action=hasData?scoreFromThresholds(cvr,[{min:.05,score:90},{min:.03,score:75},{min:.01,score:55},{min:.001,score:35},{min:0,score:10}]):0
  const overall=hasData?Math.round(interest*.35+read*.25+action*.4):0
  return {hasData,totals,daily,engagement,pageDepth,cvr,interest,read,action,overall}
}
function scoreLabel(score){
  if(score>=75) return '高い'
  if(score>=50) return '注意'
  if(score>=25) return '低い'
  return '要確認'
}
function percentLabel(value,digits=1){
  if(value===null||value===undefined||Number.isNaN(Number(value))) return '--'
  return `${(Number(value)*100).toFixed(digits)}%`
}
function latestAnalysisResult(){return (detailState.analysisResults||[])[0]||null}
async function requestCodexProposal(){
  const analysis=latestAnalysisResult()
  const latest=latestProposeJob()
  const running=latest&&(latest.status==='queued'||latest.status==='running')
  if(running){
    notice('Codex提案作成は実行中です。完了まで再実行せず、ステータスを更新します。')
    await loadDetailData(true)
    return
  }
  return enqueueLpJob('propose_improvements',{executor:'codex',force:Boolean(analysis),knowledge_files:['docs/ai-proposal-prompt.md','docs/ai-html-edit-prompt.md','docs/ai-improvement-logic.md','docs/ga4-scoring-logic.md']})
}

function currentVersions(){return detailState.versions||[]}
function versionStatus(version){
  if(version?.is_production) return {label:'公開中',tone:'ok'}
  if(version?.published_at) return {label:'公開履歴',tone:'warn'}
  return {label:'下書き',tone:'warn'}
}
function renderMiniTrendSvg(values){
  if(!values.length) return '<div class="ga4-empty">折れ線用のデータがありません。</div>'
  const max=Math.max(...values,1)
  const min=Math.min(...values,0)
  const range=Math.max(max-min,1)
  const points=values.map((value,index)=>{
    const x=(index/(Math.max(values.length-1,1)))*100
    const y=90-((value-min)/range)*70
    return `${x},${y}`
  }).join(' ')
  return `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points="${points}" fill="none" stroke="#1768f2" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`
}

function defaultEventMappings(){
  return {
    cta:['cta_click','lp_cta_click'],
    line:['line_click','line_tap','click_line'],
    reservation:['reservation_click','booking_click','reserve_click','hotpepper_click'],
    scroll_25:['scroll_25'],
    scroll_50:['scroll_50'],
    scroll_75:['scroll_75'],
    scroll_90:['scroll','scroll_90'],
  }
}
function normalizeEventMappings(value){
  const defaults=defaultEventMappings()
  const source=value&&typeof value==='object'?value:{}
  const result={}
  Object.keys(defaults).forEach(key=>{
    const list=Array.isArray(source[key])?source[key]:defaults[key]
    result[key]=[...new Set(list.map(item=>String(item||'').trim()).filter(Boolean))]
  })
  return result
}
function eventListToText(list){return (Array.isArray(list)?list:[]).join('\n')}
function eventTextToList(text){return [...new Set(String(text||'').split(/[\n,]/).map(item=>item.trim()).filter(Boolean))]}
function eventMappingLabel(key){return ({cta:'CTAクリック',line:'LINEクリック',reservation:'予約意向クリック',scroll_25:'25%到達',scroll_50:'50%到達',scroll_75:'75%到達',scroll_90:'90%到達'})[key]||key}

function ga4ConfigFor(row){
  if(!ga4AdminState.configs[row.id]){
    ga4AdminState.configs[row.id]={
      propertyId: row.propertyId||'',
      pagePath: row.pagePath||defaultGa4PagePath(row.folderPath),
      measurementId: row.measurementId||'',
      gtmContainerId: row.gtmContainerId||'',
      eventMappings: normalizeEventMappings(row.eventMappings),
      isActive: row.isActive!==false,
      candidates: [],
      candidateError: '',
      candidateLoaded: false,
      saveStatus: '',
    }
  }
  return ga4AdminState.configs[row.id]
}
function setGa4ConfigValue(lpProjectId,key,value){
  const config=ga4AdminState.configs[lpProjectId]
  if(!config) return
  config[key]=value
  config.saveStatus=''
}
function setGa4EventMapping(lpProjectId,key,text){
  const config=ga4AdminState.configs[lpProjectId]
  if(!config) return
  config.eventMappings=normalizeEventMappings(config.eventMappings)
  config.eventMappings[key]=eventTextToList(text)
  config.saveStatus=''
}
async function loadDashboardData(force=false){
  const auth=currentAuth()
  if(!auth.supabase) return
  if(dashboardState.loading) return new Promise(resolve=>(dashboardState.waiters||=[]).push(resolve))
  if((dashboardState.loaded||dashboardState.error)&&!force) return
  dashboardState.loading=true
  dashboardState.error=''
  if(['dashboard','lp-variants','client'].includes(page)) renderWithDetailMenu()
  try{
    const [overviewResult,creationJobResult,recentJobResult,analyticsResult]=await Promise.all([
      auth.supabase.from('lp_dashboard_overview').select('*').order('client_name').order('lp_name'),
      auth.supabase.from('lp_jobs').select('*').eq('job_type','create_preview_folder').order('created_at',{ascending:false}).limit(80),
      auth.supabase.from('lp_jobs').select('id,lp_project_id,job_type,status,error_message,updated_at,created_at').order('created_at',{ascending:false}).limit(500),
      auth.supabase.from('lp_analytics_settings').select('lp_project_id,ga4_property_id,ga4_measurement_id,ga4_page_path,gtm_container_id,is_active'),
    ])
    if(overviewResult.error) throw overviewResult.error
    if(creationJobResult.error) throw creationJobResult.error
    if(recentJobResult.error) throw recentJobResult.error
    if(analyticsResult.error) throw analyticsResult.error
    dashboardState.rows=(overviewResult.data||[]).filter(row=>row.status!=='archived'&&row.project_status!=='archived')
    dashboardState.lpCreationJobs=creationJobResult.data||[]
    dashboardState.recentJobs=recentJobResult.data||[]
    dashboardState.analyticsSettings=analyticsResult.data||[]
    dashboardState.analyticsSettingsLoaded=true
    if(dashboardState.rows.length&&!dashboardState.rows.some(row=>row.lp_project_id===selectedLpProjectId)){
      setSelectedFromRow(dashboardState.rows[0])
    }
    dashboardState.loaded=true
  }catch(error){
    console.error(error)
    dashboardState.error=error?.message||'ダッシュボードデータの取得に失敗しました。'
  }finally{
    dashboardState.loading=false
    if(needsDashboardData(page)) renderWithDetailMenu()
    for(const resolve of (dashboardState.waiters||=[]).splice(0))resolve()
  }
}
async function loadApiLogData(force=false){
  const auth=currentAuth()
  if(!auth.isAdmin||!auth.supabase) return
  if(apiLogState.loading) return
  if(apiLogState.loaded&&!force) return
  apiLogState.loading=true
  apiLogState.error=''
  if(page==='api-logs') renderWithDetailMenu()
  try{
    const {data,error}=await auth.supabase.from('api_logs_overview').select('*').order('created_at',{ascending:false}).limit(120)
    if(error) throw error
    apiLogState.rows=data||[]
    apiLogState.loaded=true
  }catch(error){
    console.error(error)
    apiLogState.error=error?.message||'APIログの取得に失敗しました。'
  }finally{
    apiLogState.loading=false
    if(page==='api-logs') renderWithDetailMenu()
  }
}
async function loadUserSettingsData(force=false){
  const auth=currentAuth()
  if(!auth.isAdmin||!auth.supabase) return
  if(userSettingsState.loading) return
  if(userSettingsState.loaded&&!force) return
  userSettingsState.loading=true
  userSettingsState.error=''
  if(page==='user-settings') renderWithDetailMenu()
  try{
    const [usersResult,projectsResult,membershipsResult,profilesResult]=await Promise.all([
      auth.supabase.from('access_users').select('id,email,full_name,role,is_active,is_protected,created_at,updated_at').order('role',{ascending:false}).order('email'),
      auth.supabase.from('lp_projects').select('id,name,folder_path,public_url,client_id,clients(name)').order('name'),
      auth.supabase.from('access_user_lp_projects').select('access_user_id,lp_project_id'),
      auth.supabase.from('profiles').select('id,email,full_name'),
    ])
    if(usersResult.error) throw usersResult.error
    if(projectsResult.error) throw projectsResult.error
    if(membershipsResult.error) throw membershipsResult.error
    if(profilesResult.error) throw profilesResult.error
    const profileByEmail=new Map((profilesResult.data||[]).map(profile=>[String(profile.email||'').toLowerCase(),profile]))
    userSettingsState.users=(usersResult.data||[]).map(user=>({
      ...user,
      profile: profileByEmail.get(String(user.email||'').toLowerCase())||null,
    }))
    userSettingsState.projects=projectsResult.data||[]
    userSettingsState.memberships=membershipsResult.data||[]
    userSettingsState.loaded=true
  }catch(error){
    console.error(error)
    userSettingsState.error=error?.message||'ユーザー設定データの取得に失敗しました。'
  }finally{
    userSettingsState.loading=false
    if(page==='user-settings') renderWithDetailMenu()
  }
}
async function loadGa4AdminData(force=false){
  const auth=currentAuth()
  if(!auth.isAdmin||!auth.supabase) return
  if(ga4AdminState.loading) return
  if(ga4AdminState.loaded&&!force) return
  ga4AdminState.loading=true
  ga4AdminState.error=''
  if(page==='ga4-admin') renderWithDetailMenu()
  try{
    const [lpResult,syncResult,metricResult]=await Promise.all([
      auth.supabase.from('lp_projects').select('id,name,folder_path,ga4_page_path,public_url,status,client_id,clients(id,name,slug,ga4_property_id),lp_analytics_settings(ga4_property_id,ga4_page_path,ga4_measurement_id,gtm_container_id,is_active,event_mappings)').order('name'),
      auth.supabase.from('ga4_sync_jobs').select('lp_project_id,status,error_message,started_at,finished_at').order('started_at',{ascending:false}).limit(200),
      auth.supabase.from('ga4_daily_metrics').select('lp_project_id,metric_date,sessions,total_users,screen_page_views,conversions,event_count,engagement_rate').order('metric_date',{ascending:false}).limit(500),
    ])
    if(lpResult.error) throw lpResult.error
    if(syncResult.error) throw syncResult.error
    if(metricResult.error) throw metricResult.error
    const latestSyncByLp=new Map()
    ;(syncResult.data||[]).forEach(row=>{if(!latestSyncByLp.has(row.lp_project_id)) latestSyncByLp.set(row.lp_project_id,row)})
    const latestMetricByLp=new Map()
    ;(metricResult.data||[]).forEach(row=>{if(!latestMetricByLp.has(row.lp_project_id)) latestMetricByLp.set(row.lp_project_id,row)})
    ga4AdminState.rows=(lpResult.data||[]).map(lp=>{
      const sync=latestSyncByLp.get(lp.id)||null
      const metric=latestMetricByLp.get(lp.id)||null
      const settings=Array.isArray(lp.lp_analytics_settings)?lp.lp_analytics_settings[0]:lp.lp_analytics_settings
      const propertyId=settings?.ga4_property_id?.trim()||lp.clients?.ga4_property_id?.trim()||''
      const pagePath=settings?.ga4_page_path?.trim()||lp.ga4_page_path?.trim()||''
      return {
        id: lp.id,
        clientId: lp.client_id,
        name: lp.name,
        folderPath: lp.folder_path,
        publicUrl: lp.public_url,
        status: lp.status,
        clientName: lp.clients?.name||'未設定',
        clientSlug: lp.clients?.slug||'',
        propertyId,
        pagePath,
        measurementId: settings?.ga4_measurement_id||'',
        gtmContainerId: settings?.gtm_container_id||'',
        eventMappings: normalizeEventMappings(settings?.event_mappings),
        isActive: settings?.is_active!==false,
        hasProperty: Boolean(propertyId),
        hasPagePath: Boolean(pagePath),
        latestSync: sync,
        latestMetric: metric,
      }
    })
    ga4AdminState.rows.forEach(row=>{
      const config=ga4ConfigFor(row)
      if(!config.propertyId) config.propertyId=row.propertyId||''
      if(!config.pagePath) config.pagePath=row.pagePath||defaultGa4PagePath(row.folderPath)
    })
    ga4AdminState.loaded=true
  }catch(error){
    console.error(error)
    ga4AdminState.error=error?.message||'GA4確認データの取得に失敗しました。'
  }finally{
    ga4AdminState.loading=false
    if(page==='ga4-admin') renderWithDetailMenu()
  }
}
async function discoverGa4Candidates(lpProjectId){
  const auth=currentAuth()
  if(!auth.isAdmin||!auth.supabase) return
  const config=ga4AdminState.configs[lpProjectId]
  if(!config) return
  ga4AdminState.busy[lpProjectId]='discover'
  if(page==='ga4-admin') renderWithDetailMenu()
  try{
    const {data,error}=await auth.supabase.functions.invoke('ga4-property-discovery',{body:{lp_project_id:lpProjectId}})
    if(error) throw error
    config.candidates=data?.candidates||[]
    config.candidateError=''
    config.candidateLoaded=true
    config.saveStatus=''
    if(!config.propertyId&&config.candidates.length===1){
      config.propertyId=config.candidates[0].propertyId
      config.measurementId=config.candidates[0].measurementId||''
    }
    notice(`GA4候補を${config.candidates.length}件取得しました。`)
  }catch(error){
    console.error(error)
    config.candidateError=error?.message||'GA4候補の取得に失敗しました。'
    notice(config.candidateError)
  }finally{
    delete ga4AdminState.busy[lpProjectId]
    if(page==='ga4-admin') renderWithDetailMenu()
  }
}
async function saveGa4Config(lpProjectId){
  const auth=currentAuth()
  if(!auth.isAdmin||!auth.supabase) return
  const row=ga4AdminState.rows.find(item=>item.id===lpProjectId)
  const config=ga4AdminState.configs[lpProjectId]
  if(!row||!config) return
  const propertyId=String(config.propertyId||'').trim()
  const pagePath=String(config.pagePath||'').trim()
  if(!propertyId){
    notice('GA4 Property を選択してください。')
    return
  }
  if(!pagePath){
    notice('Page Path を入力してください。')
    return
  }
  ga4AdminState.busy[lpProjectId]='save'
  if(page==='ga4-admin') renderWithDetailMenu()
  try{
    const {error}=await auth.supabase.from('lp_analytics_settings').upsert({
      lp_project_id: lpProjectId,
      ga4_property_id: propertyId,
      ga4_page_path: pagePath,
      ga4_measurement_id: String(config.measurementId||'').trim()||null,
      gtm_container_id: String(config.gtmContainerId||'').trim()||null,
      event_mappings: normalizeEventMappings(config.eventMappings),
      is_active: config.isActive!==false,
    },{onConflict:'lp_project_id'}).select('lp_project_id').single()
    if(error) throw error
    dashboardState.loaded=false
    config.saveStatus='saved'
    notice('GA4設定を保存しました。')
    await loadGa4AdminData(true)
  }catch(error){
    console.error(error)
    config.saveStatus='error'
    notice(error?.message||'GA4設定の保存に失敗しました。')
  }finally{
    delete ga4AdminState.busy[lpProjectId]
    if(page==='ga4-admin') renderWithDetailMenu()
  }
}
async function runGa4Action(lpProjectId){
  const auth=currentAuth()
  if(!auth.isAdmin||!auth.supabase) return
  ga4AdminState.busy[lpProjectId]='sync'
  if(page==='ga4-admin') renderWithDetailMenu()
  try{
    const today=new Date()
    const from=new Date(today)
    from.setDate(today.getDate()-6)
    const {data,error}=await auth.supabase.functions.invoke('ga4-sync',{body:{lp_project_id:lpProjectId,date_from:formatIsoDate(from),date_to:formatIsoDate(today)}})
    if(error) throw error
    const job=data?.jobs?.[0]
    if(job?.status==='failed'||job?.status==='skipped') throw new Error(job.error_message||'GA4取得に失敗しました。')
    notice('GA4接続テスト兼データ取得を実行しました。')
    await loadGa4AdminData(true)
  }catch(error){
    console.error(error)
    notice(error?.message||'GA4処理に失敗しました。')
  }finally{
    delete ga4AdminState.busy[lpProjectId]
    if(page==='ga4-admin') renderWithDetailMenu()
  }
}
async function loadDetailData(force=false){
  const auth=currentAuth()
  const selectedRow=getSelectedDashboardRow()
  if(!auth.supabase||!selectedRow?.lp_project_id) return
  if(detailState.loading) return
  if(detailState.loadedFor===selectedRow.lp_project_id&&!force) return
  detailState.loading=true
  detailState.error=''
  if(['detail','analysis','proposals','execution','versions','history'].includes(page)) renderWithDetailMenu()
  try{
    const lpProjectId=selectedRow.lp_project_id
    const [overviewResult,metricResult,analysisResult,versionResult,deploymentResult,jobResult,artifactResult,usageResult]=await Promise.all([
      auth.supabase.from('lp_dashboard_overview').select('*').eq('lp_project_id',lpProjectId).single(),
      auth.supabase.from('ga4_daily_metrics').select('metric_date,source_medium,sessions,total_users,screen_page_views,conversions,event_count,engagement_rate,synced_at').eq('lp_project_id',lpProjectId).order('metric_date',{ascending:true}).limit(1000),
      auth.supabase.from('ai_analysis_results').select('*').eq('lp_project_id',lpProjectId).order('created_at',{ascending:false}).limit(10),
      auth.supabase.from('git_versions').select('*').eq('lp_project_id',lpProjectId).order('created_at',{ascending:false}).limit(30),
      auth.supabase.from('production_deployments').select('*').eq('lp_project_id',lpProjectId).order('created_at',{ascending:false}).limit(30),
      auth.supabase.from('lp_jobs').select('*').eq('lp_project_id',lpProjectId).order('created_at',{ascending:false}).limit(20),
      auth.supabase.from('lp_job_artifacts').select('*').eq('lp_project_id',lpProjectId).order('created_at',{ascending:false}).limit(30),
      auth.supabase.from('lp_ai_usage_logs').select('*').eq('lp_project_id',lpProjectId).order('created_at',{ascending:false}).limit(30),
    ])
    if(overviewResult.error) throw overviewResult.error
    if(metricResult.error) throw metricResult.error
    if(analysisResult.error) throw analysisResult.error
    if(versionResult.error) throw versionResult.error
    if(deploymentResult.error) throw deploymentResult.error
    if(jobResult.error) throw jobResult.error
    if(artifactResult.error) throw artifactResult.error
    if(usageResult.error) throw usageResult.error
    detailState.overview=overviewResult.data||selectedRow
    detailState.metrics=metricResult.data||[]
    detailState.analysisResults=analysisResult.data||[]
    detailState.versions=versionResult.data||[]
    detailState.deployments=deploymentResult.data||[]
    detailState.jobs=jobResult.data||[]
    detailState.artifacts=artifactResult.data||[]
    detailState.usageLogs=usageResult.data||[]
    const jobIds=detailState.jobs.map(job=>job.id).filter(Boolean)
    if(jobIds.length){
      const stepResult=await auth.supabase.from('lp_job_steps').select('*').in('job_id',jobIds).order('created_at',{ascending:false}).limit(120)
      if(stepResult.error) throw stepResult.error
      detailState.jobSteps=stepResult.data||[]
    }else{
      detailState.jobSteps=[]
    }
    detailState.loadedFor=lpProjectId
    setSelectedFromRow(detailState.overview)
  }catch(error){
    console.error(error)
    detailState.error=error?.message||'LP詳細データの取得に失敗しました。'
  }finally{
    detailState.loading=false
    if(['detail','analysis','proposals','execution','versions','history'].includes(page)) renderWithDetailMenu()
  }
}
async function runLpAnalysis(){
  const auth=currentAuth()
  const selectedRow=getSelectedDashboardRow()
  if(!auth.supabase||!selectedRow?.lp_project_id) return
  try{
    const {error}=await auth.supabase.rpc('generate_lp_analysis',{target_lp_project_id:selectedRow.lp_project_id})
    if(error) throw error
    notice('AI分析を実行しました。結果を更新します。')
    await Promise.all([loadDetailData(true),loadDashboardData(true)])
  }catch(error){
    console.error(error)
    notice(error?.message||'AI分析の実行に失敗しました。')
  }
}

function vpsApiConfig(){
  const url=String(window.AILP_VPS_API_URL||'/.netlify/functions/ailp-job').replace(/\/$/,'')
  const token=String(window.AILP_VPS_API_TOKEN||'')
  return {url,token,usesProxy:url.includes('/.netlify/functions/ailp-job')}
}

function vpsEndpointForJob(jobType){
  if(jobType==='propose_improvements') return '/api/jobs/propose'
  if(jobType==='apply_to_draft') return '/api/jobs/apply-draft'
  if(jobType==='publish_version') return '/api/jobs/publish'
  return ''
}

async function enqueueLpJobViaVps(jobType,payload,lpProjectId){
  const config=vpsApiConfig()
  const endpoint=vpsEndpointForJob(jobType)
  if(!config.url||!endpoint) return null
  const headers={'content-type':'application/json'}
  if(config.token) headers['x-ailp-vps-token']=config.token
  const url=config.usesProxy?config.url:`${config.url}${endpoint}`
  const requestBody=config.usesProxy
    ? {job_type:jobType,lp_project_id:lpProjectId,payload}
    : {lp_project_id:lpProjectId,payload}
  const response=await fetch(url,{
    method:'POST',
    headers,
    body:JSON.stringify(requestBody)
  })
  const body=await response.json().catch(()=>({}))
  if(!response.ok||body.ok===false) throw new Error(body.error||body.message||`VPS API error: ${response.status}`)
  return {id:body.job_id,status:body.status||'running',source:'vps-api'}
}

async function enqueueLpJob(jobType,payload={}){
  const auth=currentAuth()
  const selectedRow=getSelectedDashboardRow()
  if(!auth.supabase||!selectedRow?.lp_project_id){notice('LPが選択されていません。');return}
  try{
    let vpsJob=null
    try{
      vpsJob=await enqueueLpJobViaVps(jobType,payload,selectedRow.lp_project_id)
    }catch(vpsError){
      console.warn('VPS API job enqueue failed; falling back to Supabase queue',vpsError)
    }
    if(vpsJob){
      notice(`VPS APIへジョブを投入しました: ${jobType}`)
      await loadDetailData(true)
      return vpsJob
    }
    const {data,error}=await auth.supabase.from('lp_jobs').insert({
      lp_project_id:selectedRow.lp_project_id,
      job_type:jobType,
      payload,
    }).select('id,status').single()
    if(error) throw error
    notice(`ジョブを投入しました: ${jobType}`)
    await loadDetailData(true)
    return data
  }catch(error){
    console.error(error)
    notice(error?.message||'ジョブ投入に失敗しました。')
  }
}

async function createLpVariant(source='copy_current_lp'){
  const auth=currentAuth()
  const selectedRow=getSelectedDashboardRow()
  if(!auth.supabase||!selectedRow?.lp_project_id){notice('コピー元LPが選択されていません。');return}
  if(hasActiveLpCreationJob()){
    notice('LP作成ジョブが実行中です。完了まで再作成はできません。')
    await loadDashboardData(true)
    return
  }
  const sameClientRows=getSelectedClientRows()
  const nextNumber=sameClientRows.length+1
  const lpName=`${selectedRow.client_name||selectedRow.lp_name} LP${Math.max(2,nextNumber)}`
  try{
    const {data,error}=await auth.supabase.from('lp_jobs').insert({
      lp_project_id:selectedRow.lp_project_id,
      job_type:'create_preview_folder',
      payload:{
        action:'create_lp_variant',
        source,
        lp_name:lpName,
        source_lp_project_id:selectedRow.lp_project_id,
        note:'新規LP作成後、LP単位でGA4/GTM設定が必要です。'
      }
    }).select('id,status').single()
    if(error) throw error
    notice(`${lpName} の作成ジョブを投入しました。完了後にLP一覧を更新してください。`)
    await Promise.all([loadDetailData(true),loadDashboardData(true)])
    return data
  }catch(error){
    console.error(error)
    notice(error?.message||'LP追加ジョブの投入に失敗しました。')
  }
}

async function archiveLpVariant(lpProjectId){
  const auth=currentAuth()
  if(!auth.supabase||!lpProjectId) return
  const row=(dashboardState.rows||[]).find(item=>item.lp_project_id===lpProjectId)
  const isPrimary=row?.is_primary===true||Number(row?.lp_number||0)===1||String(row?.folder_path||'').endsWith('/lp1')
  if(isPrimary){notice('mainLPは削除できません。');return}
  try{
    const {error}=await auth.supabase.from('lp_projects').update({status:'archived'}).eq('id',lpProjectId)
    if(error) throw error
    await auth.supabase.from('lp_analytics_settings').update({is_active:false}).eq('lp_project_id',lpProjectId)
    notice('LPを一覧から削除しました。履歴とファイルは保持しています。')
    if(selectedLpProjectId===lpProjectId){
      const fallback=getSelectedClientRows().find(item=>item.lp_project_id!==lpProjectId)
      if(fallback) setSelectedFromRow(fallback)
    }
    await Promise.all([loadDashboardData(true),loadDetailData(true)])
  }catch(error){
    console.error(error)
    notice(error?.message||'LP削除に失敗しました。')
  }
}

function latestDraftArtifact(){
  return (detailState.artifacts||[]).find(item=>['draft_lp_update','preview_folder'].includes(item.artifact_type))
}
function latestApplyJob(){
  return (detailState.jobs||[]).find(job=>job.job_type==='apply_to_draft')||null
}
function latestSuccessfulApplyJob(){
  return (detailState.jobs||[]).find(job=>job.job_type==='apply_to_draft'&&job.status==='succeeded')||null
}
function latestPublishJob(){
  return (detailState.jobs||[]).find(job=>job.job_type==='publish_version')||null
}
function latestSuccessfulPublishJob(){
  return (detailState.jobs||[]).find(job=>job.job_type==='publish_version'&&job.status==='succeeded')||null
}
function publishMatchesDraft(publishJob,draftJob,draftArtifact){
  if(!publishJob||publishJob.job_type!=='publish_version') return false
  const payload=publishJob.payload||{}
  const draftJobId=draftJob?.id||draftArtifact?.job_id||''
  const draftCommit=draftArtifact?.commit_sha||draftJob?.commit_sha||''
  const sourceJobIds=[payload.draft_job_id,payload.source_draft_job_id].filter(Boolean).map(String)
  const sourceCommits=[payload.commit_sha,payload.source_commit_sha].filter(Boolean).map(String)
  return Boolean((draftJobId&&sourceJobIds.includes(String(draftJobId)))||(draftCommit&&sourceCommits.includes(String(draftCommit))))
}
function latestPublishJobForDraft(draftJob,draftArtifact){
  if(!draftJob&&!draftArtifact) return latestPublishJob()
  return (detailState.jobs||[]).find(job=>job.job_type==='publish_version'&&publishMatchesDraft(job,draftJob,draftArtifact))||null
}
function latestSuccessfulPublishJobForDraft(draftJob,draftArtifact){
  if(!draftJob&&!draftArtifact) return latestSuccessfulPublishJob()
  return (detailState.jobs||[]).find(job=>job.job_type==='publish_version'&&job.status==='succeeded'&&publishMatchesDraft(job,draftJob,draftArtifact))||null
}
function hasActiveJobType(type){
  return (detailState.jobs||[]).some(job=>job.job_type===type&&isActiveJob(job))
}
function latestProposeJob(){
  const jobs=(detailState.jobs||[]).filter(job=>job.job_type==='propose_improvements'&&job.payload?.executor==='codex')
  return jobs.find(job=>isActiveJob(job))||jobs.find(job=>job.status==='succeeded')||jobs[0]||null
}
function artifactForJob(job){
  if(!job) return null
  return (detailState.artifacts||[]).find(item=>item.job_id===job.id)||null
}
function withCacheKey(url,key){
  const clean=String(url||'').trim()
  if(!clean) return ''
  const cacheKey=String(key||'').trim()
  if(!cacheKey) return clean
  return `${clean}${clean.includes('?')?'&':'?'}v=${encodeURIComponent(cacheKey.slice(0,12))}`
}
function draftPreviewUrlFor(job,artifact){
  const filePath=String(artifact?.file_path||'').replace(/^\/+|\/+$/g,'')
  const commit=artifact?.metadata?.preview_folder_main_commit_sha||artifact?.commit_sha||job?.payload?.preview_folder_main_commit_sha||job?.commit_sha||''
  if(filePath.startsWith('ailp-previews/')) return withCacheKey(`https://dec-site.netlify.app/${filePath}/`,commit)
  const stored=artifact?.preview_url||job?.preview_url||''
  if(stored.includes('dec-site.site/ailp-previews/')) return withCacheKey(stored.replace('https://dec-site.site/','https://dec-site.netlify.app/'),commit)
  return withCacheKey(stored,commit)
}
function usageForJob(job){
  if(!job) return null
  return (detailState.usageLogs||[]).find(item=>item.job_id===job.id)||null
}
function stepsForJob(job){
  if(!job) return []
  return (detailState.jobSteps||[])
    .filter(item=>item.job_id===job.id)
    .sort((a,b)=>String(a.created_at||'').localeCompare(String(b.created_at||'')))
}
function jobProgressLabel(step){
  const labels={
    codex_context_load:'LPデータ・HTML/CSSを読み込み中',
    codex_proposal_linked:'保存済みCodex提案を反映',
    codex_task_ready:'Codex用タスク作成完了',
    workspace_prepare:'作業領域を準備中',
    workspace_ready:'作業領域の準備完了',
    lp_context_load:'GA4・LP情報を読み込み中',
    lp_context_ready:'GA4・LP情報の読み込み完了',
    source_context_load:'現在HTML/CSSを読み込み中',
    ai_proposal_start:'AI提案を作成中',
    ai_proposal_attempt:'AI提案をリクエスト中',
    ai_proposal_attempt_failed:'AI提案リクエストを再試行中',
    ai_proposal_heuristic_fallback:'フォールバック提案を作成',
    ai_proposal_saved:'AI提案を保存完了',
    measurement_fallback:'計測不足向け提案を保存',
  }
  return labels[step?.step]||step?.summary||step?.step||'処理中'
}
function jobElapsedSeconds(job){
  const base=job?.updated_at||job?.created_at
  if(!base) return 0
  const started=new Date(job.created_at||base).getTime()
  if(!Number.isFinite(started)) return 0
  const end=isActiveJob(job)?Date.now():new Date(job.updated_at||job.finished_at||base).getTime()
  return Math.max(0,Math.round((end-started)/1000))
}
function activeJobPhaseSteps(job){
  if(!job) return []
  const elapsed=jobElapsedSeconds(job)
  const type=job.job_type
  const isQueued=job.status==='queued'
  const currentIndex=isQueued?0:elapsed<10?1:elapsed<25?2:elapsed<45?3:4
  const templates=type==='propose_improvements'
    ? ['VPS/APIがjobを拾う準備中','GA4・HTML/CSS・ノウハウmdを読み込み中','Codexで改善案を整理中','提案をSupabaseへ保存中','画面反映を確認中']
    : type==='apply_to_draft'
      ? ['VPS/APIがjobを拾う準備中','改善案と現在HTML/CSSを読み込み中','CodexでHTMLを自然に書き換え中','previewフォルダとGit branchを作成中','preview URLと履歴を保存中']
      : type==='publish_version'
        ? ['VPS/APIがjobを拾う準備中','承認済みdraftを確認中','main用ファイルへ反映中','Git commit / push 実行中','本番URLと履歴を保存中']
        : ['VPS/APIがjobを拾う準備中','LP情報を読み込み中','処理を実行中','結果を保存中','画面反映を確認中']
  return templates.map((label,index)=>({
    step:`phase_${index+1}`,
    summary:label,
    status:index<currentIndex?'succeeded':index===currentIndex?'running':'queued',
    created_at:job.updated_at||job.created_at,
    estimated:true,
  }))
}
function jobProgressHtml(job){
  if(!job) return ''
  const recorded=stepsForJob(job).slice(-8)
  const steps=recorded.length?recorded:(isActiveJob(job)?activeJobPhaseSteps(job):[])
  if(!steps.length) return ''
  const elapsed=jobElapsedSeconds(job)
  const latestStep=steps[steps.length-1]
  const isEstimated=!recorded.length
  return `<div class="job-progress ${isEstimated?'estimated':''}"><div class="version-history-heading"><div><span>PROCESS</span><h3>途中経過</h3></div><small>${isActiveJob(job)?`自動更新中 / 経過 ${elapsed}秒`:`最終更新 ${escapeHtml(formatDisplayDate(latestStep?.created_at))}`}</small></div>${isEstimated?'<p class="job-progress-note">workerから詳細stepが返るまで、状態と経過時間から現在の処理を表示しています。</p>':''}<ol>${steps.map((step,index)=>{const isLatest=index===steps.length-1;const effectiveStatus=step.status==='running'&&(!isLatest||!isActiveJob(job))?'succeeded':step.status;return `<li class="${effectiveStatus==='running'?'current':''}"><span>${statusBadge(effectiveStatus||'done',(effectiveStatus==='failed'||effectiveStatus==='error')?'error':effectiveStatus==='running'?'warn':effectiveStatus==='queued'?'warn':'ok')}</span><b>${escapeHtml(jobProgressLabel(step))}</b><small>${step.estimated?`${elapsed}秒経過`:escapeHtml(formatDisplayDate(step.created_at))}</small></li>`}).join('')}</ol></div>`
}
function versionForJob(job,artifact){
  const commit=artifact?.commit_sha||job?.commit_sha
  if(!commit) return null
  return (detailState.versions||[]).find(item=>item.commit_sha===commit)||null
}
function queuedWaitSeconds(job){
  if(!job?.created_at||job.status!=='queued') return 0
  const started=new Date(job.created_at).getTime()
  if(!Number.isFinite(started)) return 0
  return Math.max(0,Math.round((Date.now()-started)/1000))
}
function queuedWaitDetail(job,normalDetail){
  const seconds=queuedWaitSeconds(job)
  if(seconds>=20) return `worker/APIの拾い上げ待ちが${seconds}秒続いています。通常は数秒で処理中に変わります。`
  if(seconds>0) return `${normalDetail}（待機 ${seconds}秒）`
  return normalDetail
}
function draftStatusSummary(job){
  if(!job) return {label:'未実行',tone:'warn',detail:'まだdraft生成ジョブはありません。'}
  if(job.status==='succeeded') return {label:'成功',tone:'ok',detail:'draft生成が完了しています。'}
  if(job.status==='failed') return {label:'失敗',tone:'error',detail:job.error_message||'draft生成に失敗しました。'}
  if(job.status==='running') return {label:'処理中',tone:'warn',detail:'VPS workerがdraftを生成中です。'}
  return {label:'待機中',tone:'warn',detail:queuedWaitDetail(job,'VPS workerの実行待ちです。')}
}
function proposeStatusSummary(job){
  if(!job) return {label:'未作成',tone:'warn',detail:'まだAI提案作成ジョブはありません。'}
  if(job.status==='succeeded'&&job.payload?.executor==='codex'&&!job.payload?.ai_analysis_result_id) return {label:'Codex待ち',tone:'warn',detail:job.result_summary||'Codex用タスクを作成しました。Codexが提案を保存するのを待っています。'}
  if(job.status==='succeeded') return {label:'成功',tone:'ok',detail:job.result_summary||'AI提案が作成されました。'}
  if(job.status==='failed') return {label:'失敗',tone:'error',detail:job.error_message||'AI提案の作成に失敗しました。'}
  if(job.status==='running') return {label:'提案考え中',tone:'warn',detail:'VPS workerがGA4とLP内容をもとに改善案を作成中です。'}
  return {label:'待機中',tone:'warn',detail:queuedWaitDetail(job,'AI提案作成ジョブの実行待ちです。')}
}

function workflowJobMeta(job){
  if(!job) return '<span>job <b>--</b></span><span>更新 <b>--</b></span>'
  return `<span>job <b>${escapeHtml(job.id.slice(0,8))}</b></span><span>作成 <b>${escapeHtml(formatDisplayDate(job.created_at))}</b></span><span>更新 <b>${escapeHtml(formatDisplayDate(job.updated_at||job.finished_at||job.created_at))}</b></span>`
}
function workflowStatusPanel(activeStage=''){
  const analysis=latestAnalysisResult()
  const proposeJob=latestProposeJob()
  const applyJob=latestApplyJob()
  const successfulApply=latestSuccessfulApplyJob()
  const displayDraftJob=applyJob?.status==='succeeded'?applyJob:successfulApply
  const draftArtifact=displayDraftJob?artifactForJob(displayDraftJob):null
  const publishJob=latestPublishJobForDraft(displayDraftJob,draftArtifact)
  const successfulPublish=latestSuccessfulPublishJobForDraft(displayDraftJob,draftArtifact)
  const proposeStatus=proposeStatusSummary(proposeJob)
  const draftStatus=draftStatusSummary(applyJob)
  const publishStatus=publishJob?.status==='succeeded'
    ? {label:'本番反映済み',tone:'ok',detail:publishJob.result_summary||'本番URLへ反映済みです。'}
    : publishJob?.status==='failed'
      ? {label:'投稿失敗',tone:'error',detail:publishJob.error_message||'本番反映に失敗しました。'}
      : publishJob?.status==='running'
        ? {label:'投稿中',tone:'warn',detail:'VPS workerがmainへ反映しています。'}
        : publishJob?.status==='queued'
          ? {label:'投稿待機中',tone:'warn',detail:'本番反映ジョブの実行待ちです。'}
          : displayDraftJob?.status==='succeeded'
            ? {label:'投稿待ち',tone:'warn',detail:'プレビュー確認後、本番へ反映できます。'}
            : {label:'未実行',tone:'warn',detail:'draft生成後に本番反映できます。'}
  const proposalDone=Boolean(analysis||proposeJob?.status==='succeeded')
  const draftDone=Boolean(displayDraftJob?.status==='succeeded'&&draftArtifact)
  const publishDone=Boolean(successfulPublish)
  const busy=hasActiveDetailJob()
  const nextAction=busy
    ? '処理中です。自動更新または「状態を更新」で進行を確認してください。'
    : publishDone
      ? '本番反映まで完了しています。必要なら次の改善提案を作成できます。'
      : draftDone
        ? 'プレビューを確認し、問題なければ「本番へ反映」を押してください。修正したい場合は指示を書いてdraftを再生成します。'
        : proposalDone
          ? '改善案を選び、「現LP改善へ進める」または修正実行でdraft生成してください。'
          : 'まず「Codex提案を作成」を押してください。'
  const draftUrl=draftPreviewUrlFor(displayDraftJob,draftArtifact)
  const publicUrl=successfulPublish?.preview_url||publishJob?.preview_url||''
  const cards=[
    {key:'proposal',title:'1. 提案',status:proposeStatus,done:proposalDone,active:isActiveJob(proposeJob),job:proposeJob,meta:analysis?`<span>提案 <b>${escapeHtml(formatDisplayDate(analysis.created_at))}</b></span><span>model <b>${escapeHtml(analysis.model||'--')}</b></span>`:''},
    {key:'draft',title:'2. 修正 / draft生成',status:draftStatus,done:draftDone,active:isActiveJob(applyJob),job:applyJob,meta:draftUrl?`<span>preview <b><a href="${escapeHtml(draftUrl)}" target="_blank" rel="noopener">開く</a></b></span><span>commit <b>${escapeHtml((draftArtifact?.commit_sha||displayDraftJob?.commit_sha||'--').slice(0,10))}</b></span>`:''},
    {key:'publish',title:'3. 投稿 / 本番反映',status:publishStatus,done:publishDone,active:isActiveJob(publishJob),job:publishJob,meta:publicUrl?`<span>本番URL <b><a href="${escapeHtml(publicUrl)}" target="_blank" rel="noopener">開く</a></b></span><span>commit <b>${escapeHtml((successfulPublish?.commit_sha||publishJob?.commit_sha||'--').slice(0,10))}</b></span>`:''},
  ]
  return `<section class="panel workflow-status-panel"><div class="workflow-status-head"><div><span>WORKFLOW STATUS</span><h2>進行状況</h2></div><b>${escapeHtml(nextAction)}</b></div><div class="workflow-status-grid">${cards.map((card,index)=>`<div class="workflow-status-card ${card.done?'done':''} ${card.active?'active':''} ${activeStage===card.key?'current':''}"><div class="workflow-status-title"><span>${card.done?'✓':card.active?'…':index+1}</span><h3>${escapeHtml(card.title)}</h3>${statusBadge(card.status.label,card.status.tone)}</div><p>${activeDetailText(card.status.detail,card.active)}</p><div class="ga4-field-list compact">${workflowJobMeta(card.job)}${card.meta||''}${card.job?.status==='failed'?`<span>失敗理由 <b>${escapeHtml(card.job.error_message||'不明')}</b></span>`:''}</div></div>`).join('')}</div></section>`
}
function isActiveJob(job){
  return job&&['queued','running'].includes(job.status)
}
function hasActiveDetailJob(){
  return (detailState.jobs||[]).some(job=>isActiveJob(job))
}
function lpCreationJobsForClient(){
  const rows=getSelectedClientRows()
  const ids=new Set(rows.map(item=>item.lp_project_id).filter(Boolean))
  const selectedRow=getSelectedDashboardRow()
  if(selectedRow?.lp_project_id) ids.add(selectedRow.lp_project_id)
  return (dashboardState.lpCreationJobs||[]).filter(job=>{
    const payload=job.payload||{}
    return ids.has(job.lp_project_id)||ids.has(payload.source_lp_project_id)||ids.has(payload.created_lp_project_id)
  }).sort((a,b)=>String(b.created_at||'').localeCompare(String(a.created_at||'')))
}
function latestLpCreationJob(){
  const jobs=lpCreationJobsForClient()
  return jobs.find(job=>isActiveJob(job))||jobs[0]||null
}
function hasActiveLpCreationJob(){
  return lpCreationJobsForClient().some(job=>isActiveJob(job))
}
function lpCreationStatusSummary(job){
  if(!job) return {label:'待機なし',tone:'ok',detail:'LP作成ジョブはありません。'}
  if(job.status==='succeeded') return {label:'作成完了',tone:'ok',detail:job.result_summary||'LP作成が完了しています。'}
  if(job.status==='failed') return {label:'作成失敗',tone:'error',detail:job.error_message||'LP作成に失敗しました。'}
  if(job.status==='running') return {label:'作成中',tone:'warn',detail:'VPS workerがLPフォルダを作成しています。'}
  return {label:'作成待機中',tone:'warn',detail:queuedWaitDetail(job,'VPS workerの実行待ちです。')}
}
function stopDetailAutoRefresh(){
  if(detailAutoRefreshTimer){
    clearInterval(detailAutoRefreshTimer)
    detailAutoRefreshTimer=null
  }
}
function syncDetailAutoRefresh(){
  const detailPages=['detail','analysis','proposals','execution','versions','history','lp-variants']
  if(page==='lp-variants'&&hasActiveLpCreationJob()){
    if(detailAutoRefreshTimer) return
    detailAutoRefreshTimer=setInterval(()=>{
      const now=Date.now()
      if(dashboardState.loading||now-detailAutoRefreshLastAt<2500) return
      detailAutoRefreshLastAt=now
      loadDashboardData(true)
    },3000)
    return
  }
  if(!detailPages.includes(page)||!hasActiveDetailJob()){
    stopDetailAutoRefresh()
    return
  }
  if(detailAutoRefreshTimer) return
  detailAutoRefreshTimer=setInterval(()=>{
    const now=Date.now()
    if(detailState.loading||now-detailAutoRefreshLastAt<2500) return
    detailAutoRefreshLastAt=now
    loadDetailData(true)
  },3000)
}
function appliedEditsList(artifact){
  const edits=artifact?.metadata?.applied_edits
  return Array.isArray(edits)?edits:[]
}
function costLabel(usage){
  if(!usage) return '未記録'
  const jpy=Number(usage.estimated_cost_jpy||0)
  const tokens=Number(usage.total_tokens||0)
  return `約${jpy.toFixed(2)}円 / ${formatCount(tokens)} tokens`
}
async function approveLatestDraft(){
  const auth=currentAuth()
  const job=latestApplyJob()
  const artifact=artifactForJob(job)
  const version=versionForJob(job,artifact)
  if(!auth.supabase||!job||job.status!=='succeeded'){ notice('承認できる成功済みdraftがありません。'); return }
  if(!version){ notice('承認対象のバージョンが見つかりません。'); return }
  const summary=String(version.change_summary||'draft update').replace(/^\[承認済みdraft\]\s*/,'')
  try{
    const {error}=await auth.supabase.from('git_versions').update({
      change_summary:`[承認済みdraft] ${summary}`
    }).eq('id',version.id)
    if(error) throw error
    notice('draftを承認済みにしました。本番URLには反映していません。')
    await loadDetailData(true)
  }catch(error){
    console.error(error)
    notice(error?.message||'draft承認の記録に失敗しました。')
  }
}
async function publishApprovedDraft(){
  const auth=currentAuth()
  if(hasActiveJobType('publish_version')){ notice('本番反映ジョブが処理中です。完了まで再実行できません。'); return }
  const job=latestApplyJob()?.status==='succeeded'?latestApplyJob():latestSuccessfulApplyJob()
  const artifact=artifactForJob(job)
  const alreadyPublished=latestSuccessfulPublishJobForDraft(job,artifact)
  if(alreadyPublished){ notice('このdraftは本番反映済みです。再反映は不要です。'); return }
  const version=versionForJob(job,artifact)
  const approved=Boolean(version?.change_summary&&String(version.change_summary).startsWith('[承認済みdraft]'))
  if(!job||job.status!=='succeeded'||!artifact){ notice('本番反映できるdraftがありません。'); return }
  try{
    if(auth.supabase&&version&&!approved){
      const summary=String(version.change_summary||'draft update').replace(/^\[承認済みdraft\]\s*/,'')
      const {error}=await auth.supabase.from('git_versions').update({
        change_summary:`[承認済みdraft] ${summary}`
      }).eq('id',version.id)
      if(error) throw error
    }
    await enqueueLpJob('publish_version',{
      draft_job_id:job.id,
      commit_sha:artifact.commit_sha,
      source:'approved_draft',
    })
    notice('本番反映ジョブを投入しました。完了まで本番反映とdraft再生成は押せません。')
  }catch(error){
    console.error(error)
    notice(error?.message||'本番反映ジョブの投入に失敗しました。')
  }
}
function jobStatusTone(status){
  if(status==='succeeded') return 'ok'
  if(status==='failed') return 'error'
  return 'warn'
}
function jobStatusLabel(status){
  return status==='succeeded'?'成功':status==='failed'?'失敗':status==='running'?'実行中':status==='queued'?'待機中':status||'未実行'
}
function ga4FieldState(metric){
  if(!metric){
    return {
      sessions: false,
      totalUsers: false,
      pageViews: false,
      conversions: false,
    }
  }
  return {
    sessions: metric.sessions !== null && metric.sessions !== undefined,
    totalUsers: metric.total_users !== null && metric.total_users !== undefined,
    pageViews: metric.screen_page_views !== null && metric.screen_page_views !== undefined,
    conversions: metric.conversions !== null && metric.conversions !== undefined,
  }
}
function ga4Admin(){
  const auth=currentAuth()
  if(!auth.isAdmin){
    return `<div class="ga4-empty">このページは管理者のみ表示できます。</div>`
  }
  const rows=ga4AdminState.rows
  const configured=rows.filter(row=>row.isActive&&row.hasProperty&&row.hasPagePath).length
  const synced=rows.filter(row=>row.latestSync?.status==='succeeded').length
  const lastSyncRow=[...rows].sort((a,b)=>new Date(b.latestSync?.finished_at||0)-new Date(a.latestSync?.finished_at||0))[0]
  return `<div class="ga4-check-grid"><div class="heading-row"><div><div class="eyebrow">GA4 CONNECTION HEALTH</div><h1>GA4接続確認</h1><p class="page-sub">候補一覧を取得して管理者が Property を保存し、そのまま接続テスト兼データ取得まで進めます。</p></div><button class="secondary" data-action="ga4-refresh">一覧を更新</button></div>${ga4AdminState.error?`<div class="ga4-empty">${escapeHtml(ga4AdminState.error)}</div>`:''}<div class="ga4-summary-grid"><section class="ga4-summary-card"><small>対象LP数</small><strong>${rows.length}</strong><span>GA4確認対象</span></section><section class="ga4-summary-card"><small>接続設定済み</small><strong>${configured}</strong><span>Property ID と page path の両方あり</span></section><section class="ga4-summary-card"><small>最新取得成功</small><strong>${synced}</strong><span>最新 sync job が succeeded</span></section><section class="ga4-summary-card"><small>最終取得</small><strong>${lastSyncRow?.latestSync?.finished_at?formatDisplayDate(lastSyncRow.latestSync.finished_at):'未実行'}</strong><span>最新の完了時刻</span></section></div>${ga4AdminState.loading&&!rows.length?`<div class="ga4-empty">GA4確認データを読み込み中です。</div>`:''}${!rows.length&&!ga4AdminState.loading?`<div class="ga4-empty">確認対象のLPがありません。</div>`:`<section class="panel table-panel"><table class="ga4-table"><thead><tr><th>クライアント / LP</th><th>初期設定</th><th>主要項目</th><th>最新取得</th><th>操作</th></tr></thead><tbody>${rows.map(row=>{const config=ga4ConfigFor(row);const metricState=ga4FieldState(row.latestMetric);const busy=ga4AdminState.busy[row.id];const syncTone=row.latestSync?.status==='succeeded'?'ok':row.latestSync?.status==='failed'?'error':'warn';const syncLabel=row.latestSync?.status==='succeeded'?'取得成功':row.latestSync?.status==='failed'?'取得失敗':'未実行';const options=config.candidates.map((candidate,index)=>`<option value="${index}" ${config.propertyId===candidate.propertyId&&config.measurementId===(candidate.measurementId||'')?'selected':''}>${escapeHtml(candidate.accountDisplayName)} / ${escapeHtml(candidate.propertyDisplayName)} / ${escapeHtml(candidate.streamDisplayName)}${candidate.matchedHost?' [URL一致]':''}</option>`).join('');return `<tr><td><div class="lp-name">${escapeHtml(row.name)}</div><div class="client">${escapeHtml(row.clientName)}</div><div class="ga4-meta"><span>${escapeHtml(row.clientSlug||'')}</span><span>folder: <b>${escapeHtml(row.folderPath)}</b></span><span>公開URL: <b>${escapeHtml(row.publicUrl)}</b></span></div></td><td><div class="ga4-field-list compact"><span>Property ID ${row.hasProperty?statusBadge('設定済み','ok'):statusBadge('未設定','warn')}</span><span>Page Path ${row.hasPagePath?statusBadge('設定済み','ok'):statusBadge('未設定','warn')}</span><label>GA4候補<select data-action="ga4-property-select" data-lp-id="${row.id}" ${busy?'disabled':''}><option value="">候補を選択</option>${options}</select></label><label>Property ID<input type="text" value="${escapeHtml(config.propertyId||'')}" data-action="ga4-property-id-input" data-lp-id="${row.id}" placeholder="550041717" ${busy?'disabled':''}></label><label>Measurement ID（任意）<input type="text" value="${escapeHtml(config.measurementId||'')}" data-action="ga4-measurement-id-input" data-lp-id="${row.id}" placeholder="G-XXXXXXXXXX" ${busy?'disabled':''}></label><label>GTM Container ID（任意）<input type="text" value="${escapeHtml(config.gtmContainerId||'')}" data-action="ga4-gtm-container-input" data-lp-id="${row.id}" placeholder="GTM-XXXXXXX" ${busy?'disabled':''}></label><label><input type="checkbox" data-action="ga4-active-input" data-lp-id="${row.id}" ${config.isActive?'checked':''} ${busy?'disabled':''}> GA4同期を有効にする</label><label>Page Path<input type="text" value="${escapeHtml(config.pagePath||'')}" data-action="ga4-page-path-input" data-lp-id="${row.id}" placeholder="/marr/" ${busy?'disabled':''}></label><div class="ga4-current-value"><span>クライアント提供イベント名</span><b>カンマまたは改行区切りで登録</b></div>${Object.keys(defaultEventMappings()).map(key=>`<label>${escapeHtml(eventMappingLabel(key))}<textarea data-action="ga4-event-mapping-input" data-mapping-key="${escapeHtml(key)}" data-lp-id="${row.id}" ${busy?'disabled':''}>${escapeHtml(eventListToText(config.eventMappings?.[key]||[]))}</textarea></label>`).join('')}<div class="ga4-current-value"><span>現在値</span><b>${escapeHtml(row.propertyId||'未設定')}</b></div><div class="ga4-current-value"><span>現在path</span><b>${escapeHtml(row.pagePath||'未設定')}</b></div>${config.candidateLoaded?`<div class="ga4-current-value"><span>候補数</span><b>${formatCount(config.candidates.length)}件</b></div>`:''}${config.candidateError?`<div class="ga4-current-value"><span>候補エラー</span><b>${escapeHtml(config.candidateError)}</b></div>`:''}${config.saveStatus==='saved'?`<span>${statusBadge('保存済み','ok')}</span>`:''}</div></td><td><div class="ga4-field-list compact"><span>sessions <b>${metricState.sessions?'OK':'--'}</b></span><span>totalUsers <b>${metricState.totalUsers?'OK':'--'}</b></span><span>pageViews <b>${metricState.pageViews?'OK':'--'}</b></span><span>conversions <b>${metricState.conversions?'OK':'--'}</b></span></div></td><td><div class="ga4-field-list compact">${statusBadge(syncLabel,syncTone)}<span>最新日付 <b>${escapeHtml(row.latestMetric?.metric_date||'未取得')}</b></span><span>完了時刻 <b>${escapeHtml(formatDisplayDate(row.latestSync?.finished_at))}</b></span>${row.latestSync?.error_message?`<span>詳細 <b>${escapeHtml(row.latestSync.error_message)}</b></span>`:''}</div></td><td><div class="ga4-actions stack"><button class="secondary" data-action="ga4-discover" data-lp-id="${row.id}" ${busy?'disabled':''}>${busy==='discover'?'候補取得中':'候補取得'}</button><button class="secondary" data-action="ga4-save" data-lp-id="${row.id}" ${busy?'disabled':''}>${busy==='save'?'保存中':'設定保存'}</button><button class="primary" data-action="ga4-sync" data-lp-id="${row.id}" ${busy?'disabled':''}>${busy==='sync'?'取得中':'接続テスト・取得'}</button></div></td></tr>`}).join('')}</tbody></table></section>`}</div>`
}
function buttons(){
  document.querySelectorAll('[data-action]').forEach(button=>{
    button.onclick=event=>{
      const action=button.dataset.action;
      if(action==='detail'){ selected=lps.find(item=>item.name===button.dataset.name)||selected; go('detail'); }
      else if(action==='open-client'){ event.stopPropagation(); selected=lps.find(item=>item.client===button.dataset.client)||selected; go('client'); }
      else if(action==='publish'){ selected.state='公開中'; notice('LPを公開しました。公開履歴に記録されています。'); render(); }
      else if(action==='approve'){ selected.state='公開中'; notice('改善案を承認し、公開準備に進めました。'); render(); }
      else if(action==='rollback'){ notice('ロールバックを予約しました。現在のバージョンは保持されています。'); }
      else if(action==='new'){ notice('新規LP作成フローを開始しました（フロントモック）。'); }
      else if(action==='toggle-hq'){ hqEnabled=!hqEnabled; notice(`本部機能を${hqEnabled?'オン':'オフ'}にしました。`); renderWithDetailMenu(); }
      else if(action==='store'){ notice('店舗の詳細分析画面は後フェーズで実装します。'); }
      else if(action==='approve-improvement'){ improvementStage='preview'; notice('改善案を承認しました。改善版を生成し、仮URLを発行しました。'); renderWithDetailMenu(); }
      else if(action==='publish-improvement'){ improvementStage='published'; notice('新しいバージョンを公開しました。公開URLは変更されず、旧版は履歴に保存されています。'); renderWithDetailMenu(); }
      else if(action==='generate-foc'){ focStage='preview'; notice('FOC改善案を生成しました。プレビューで内容を確認してください。'); renderWithDetailMenu(); }
      else if(action==='apply-foc-instructions'){ applyFocInstructions(); notice('AIが作成した指示文を各改善項目へ反映しました。内容は編集できます。'); }
      else if(action==='publish-foc'){ focStage='published'; notice('FOC改善版を公開しました。URLはそのまま、旧版は履歴に保存されています。'); renderWithDetailMenu(); }
      else if(action==='approve-structure'){ structureStage='preview'; notice('構成改善版を生成しました。仮URLで確認してください。'); renderWithDetailMenu(); }
      else if(action==='publish-structure'){ structureStage='published'; notice('構成改善版を公開しました。'); renderWithDetailMenu(); }
      else if(action==='approve-writing'){ writingStage='preview'; notice('ライティング改善版を生成しました。仮URLで確認してください。'); renderWithDetailMenu(); }
      else if(action==='publish-writing'){ writingStage='published'; notice('ライティング改善版を公開しました。'); renderWithDetailMenu(); }
      else if(action==='generate-general'){ generalStage='preview'; notice('総合改善の実行計画を生成しました。仮版を確認してください。'); renderWithDetailMenu(); }
      else if(action==='publish-general'){ generalStage='published'; notice('総合改善版を公開しました。'); renderWithDetailMenu(); }
      else if(action==='save-base-lp'){ notice('ベースLPの設定を保存しました。初期LP制作フローで利用できます。'); }
      else if(action==='send-hearing-gpt'){ notice('クライアントへヒアリングGPTsの案内を送信しました。'); }
      else if(action==='review-hearing'){ notice('ヒアリングGPTsの提出内容を確認画面へ追加しました。'); }
      else if(action==='generate-initial-assets'){ notice('FV・オファー・CTAの画像生成を開始しました。'); }
      else if(action==='send-initial-preview'){ notice('クライアント確認用のプレビューURLを送信しました。'); }
      else if(action==='select-template'){ initialPhase=2; notice('テンプレートを選択しました。ヒアリングGPTsの案内へ進みます。'); renderWithDetailMenu(); }
      else if(action==='copy-hearing-format'){ notice('クライアント送信用のヒアリングGPTs案内文をコピーしました。'); }
      else if(action==='confirm-hearing'){ initialPhase=3; notice('ヒアリング内容を確認しました。LP制作へ進みます。'); renderWithDetailMenu(); }
      else if(action==='generate-initial-lp'){ initialPhase=4; notice('整理した情報をもとにLPの生成を開始しました。'); renderWithDetailMenu(); }
      else if(action==='issue-client-preview'){ initialPhase=5; notice('クライアント確認用のURLを発行しました。'); renderWithDetailMenu(); }
      else if(action==='send-client-revision'){ notice('クライアントからの修正依頼をAIへ送信しました。修正案を作成します。'); }
      else if(action==='prepare-publish'){ initialPhase=6; notice('公開準備へ進みます。GTM・noindex・チェックシートを確認してください。'); renderWithDetailMenu(); }
      else if(action==='publish-initial'){ notice('初期LPを公開しました。ベースLPとして登録されています。'); }
      else if(action==='ga4-refresh'){ loadGa4AdminData(true); }
      else if(action==='ga4-discover'){ discoverGa4Candidates(button.dataset.lpId); }
      else if(action==='ga4-save'){ saveGa4Config(button.dataset.lpId); }
      else if(action==='ga4-sync'){ runGa4Action(button.dataset.lpId); }
      else if(action==='dashboard-refresh'){ loadDashboardData(true); }
      else if(action==='api-log-refresh'){ loadApiLogData(true); }
      else { notice('操作を受け付けました（フロントモック）。'); }
    };
  });
  document.querySelectorAll('select[data-action="ga4-property-select"]').forEach(select=>{
    select.onchange=()=>{
      setGa4ConfigValue(select.dataset.lpId,'propertyId',select.value)
      if(page==='ga4-admin') renderWithDetailMenu()
    }
  });
  document.querySelectorAll('input[data-action="ga4-page-path-input"]').forEach(input=>{
    input.oninput=()=>{
      setGa4ConfigValue(input.dataset.lpId,'pagePath',input.value)
    }
  });
  document.querySelectorAll('textarea[data-action="ga4-event-mapping-input"]').forEach(input=>{
    input.oninput=()=>setGa4EventMapping(input.dataset.lpId,input.dataset.mappingKey,input.value)
  });
}
function go(to){location.hash=to}
function dashboard(){
  const rows=dashboardState.rows
  const liveCount=rows.filter(row=>row.publish_status==='live').length
  const configuredCount=rows.filter(row=>row.ga4_connection_status==='configured').length
  const syncedCount=rows.filter(row=>row.latest_sync_status==='succeeded').length
  const conversionAvg=rows.length?Math.round((rows.reduce((sum,row)=>sum+Number(row.conversion_rate_30d||0),0)/rows.length)*100)/100:0
  const topRows=[...rows].sort((a,b)=>Number(b.conversions_30d||0)-Number(a.conversions_30d||0)).slice(0,5)
  const issueRows=rows.filter(row=>row.ga4_connection_status!=='configured'||row.latest_sync_status==='failed'||row.publish_status!=='live').slice(0,5)
  return `<div class="heading-row"><div><div class="eyebrow">OVERVIEW</div><h1>LP管理ダッシュボード</h1><p class="page-sub">公開中LP、GA4接続、同期状態、直近30日の成果を管理者がまとめて確認できます。</p></div><div class="ga4-actions"><button class="secondary" data-action="dashboard-refresh">更新</button><button class="primary" data-action="lp-add-copy">＋ LP追加</button></div></div>${dashboardState.error?`<div class="ga4-empty">${escapeHtml(dashboardState.error)}</div>`:''}<div class="stat-grid"><div class="panel stat"><small>管理LP数</small><strong>${formatCount(rows.length)} <small>件</small></strong><span>登録済みLP</span></div><div class="panel stat"><small>公開中LP</small><strong>${formatCount(liveCount)} <small>件</small></strong><span>live flag が立っているLP</span></div><div class="panel stat"><small>GA4設定済み</small><strong>${formatCount(configuredCount)} <small>件</small></strong><span>Property ID と page path 設定済み</span></div><div class="panel stat"><small>平均CVR(30日)</small><strong>${conversionAvg.toFixed(2)} <small>%</small></strong><span>LP平均</span></div></div><div class="dashboard-grid"><section class="panel section-card"><h2>状態サマリ</h2><ul class="mini-list"><li><span>GA4同期成功</span><b>${formatCount(syncedCount)}件</b></li><li><span>GA4未設定・不足</span><b>${formatCount(rows.filter(row=>row.ga4_connection_status!=='configured').length)}件</b></li><li><span>公開未反映</span><b>${formatCount(rows.filter(row=>row.publish_status!=='live').length)}件</b></li><li><span>最新分析あり</span><b>${formatCount(rows.filter(row=>row.latest_analysis_result_id).length)}件</b></li></ul></section><section class="panel section-card"><h2>成果上位LP（直近30日）</h2>${topRows.length?`<ul class="mini-list">${topRows.map(row=>`<li><span>${escapeHtml(row.client_name)} / ${escapeHtml(row.lp_name)}</span><b>CV ${formatCount(row.conversions_30d)} / CVR ${Number(row.conversion_rate_30d||0).toFixed(2)}%</b></li>`).join('')}</ul>`:`<div class="ga4-empty">表示できる GA4 データがまだありません。</div>`}</section><section class="panel section-card"><h2>優先確認LP</h2>${issueRows.length?`<ul class="mini-list">${issueRows.map(row=>`<li><span>${escapeHtml(row.client_name)} / ${escapeHtml(row.lp_name)}</span><b>${row.ga4_connection_status!=='configured'?'GA4設定確認':row.latest_sync_status==='failed'?'同期失敗':'公開状態確認'}</b></li>`).join('')}</ul>`:`<div class="ga4-empty">優先確認項目はありません。</div>`}</section></div><section class="panel table-panel"><div class="heading-row"><div><h2>LP運用状況</h2><p class="page-sub">直近30日集計、同期状況、公開状態をLP単位で確認します。</p></div></div>${dashboardState.loading&&!rows.length?`<div class="ga4-empty">ダッシュボードデータを読み込み中です。</div>`:''}${!rows.length&&!dashboardState.loading?`<div class="ga4-empty">対象データがありません。</div>`:`<table><thead><tr><th>クライアント / LP</th><th>公開状態</th><th>GA4</th><th>直近30日</th><th>最新同期 / 分析</th></tr></thead><tbody>${rows.map(row=>`<tr><td><div class="lp-name">${escapeHtml(row.lp_name)}</div><div class="client">${escapeHtml(row.client_name)}</div><div class="ga4-meta"><span>folder: <b>${escapeHtml(row.folder_path)}</b></span><span>URL: <b>${escapeHtml(row.public_url)}</b></span></div></td><td><div class="ga4-field-list">${statusBadge(row.publish_status==='live'?'公開中':'未公開',dashboardTone(row.publish_status))}<span>version <b>${escapeHtml(row.live_version_label||'未設定')}</b></span><span>commit <b>${escapeHtml(row.live_commit_sha||'未設定')}</b></span><span>公開日時 <b>${escapeHtml(formatDisplayDate(row.live_published_at))}</b></span></div></td><td><div class="ga4-field-list">${statusBadge(row.ga4_connection_status==='configured'?'設定済み':row.ga4_connection_status==='partial'?'一部不足':'未設定',dashboardTone(row.ga4_connection_status))}<span>property <b>${escapeHtml(row.ga4_property_id||'未設定')}</b></span><span>path <b>${escapeHtml(row.ga4_page_path||'未設定')}</b></span></div></td><td><div class="ga4-field-list"><span>sessions <b>${formatCount(row.sessions_30d)}</b></span><span>users <b>${formatCount(row.total_users_30d)}</b></span><span>pageViews <b>${formatCount(row.page_views_30d)}</b></span><span>CV <b>${formatCount(row.conversions_30d)}</b></span><span>CVR <b>${row.conversion_rate_30d===null?'--':`${Number(row.conversion_rate_30d).toFixed(2)}%`}</b></span></div></td><td><div class="ga4-field-list">${statusBadge(row.latest_sync_status||'未実行',dashboardTone(row.latest_sync_status||'failed'))}<span>最終取得 <b>${escapeHtml(formatDisplayDate(row.latest_sync_finished_at))}</b></span><span>最終分析 <b>${escapeHtml(formatDisplayDate(row.latest_analysis_created_at))}</b></span>${row.latest_sync_error_message?`<span>同期エラー <b>${escapeHtml(row.latest_sync_error_message)}</b></span>`:''}</div></td></tr>`).join('')}</tbody></table>`}</section>`
}
function apiLogsAdmin(){
  const auth=currentAuth()
  if(!auth.isAdmin){
    return `<div class="ga4-empty">このページは管理者のみ表示できます。</div>`
  }
  const rows=apiLogState.rows
  const errorCount=rows.filter(row=>row.level==='error').length
  const warnCount=rows.filter(row=>row.level==='warn').length
  const latest=rows[0]?.created_at||null
  return `<div class="ga4-check-grid"><div class="heading-row"><div><div class="eyebrow">API LOGS</div><h1>APIログ確認</h1><p class="page-sub">Edge Functions の受信、検証、ジョブ投入、失敗内容を時系列で確認できます。</p></div><button class="secondary" data-action="api-log-refresh">一覧を更新</button></div>${apiLogState.error?`<div class="ga4-empty">${escapeHtml(apiLogState.error)}</div>`:''}<div class="ga4-summary-grid"><section class="ga4-summary-card"><small>表示件数</small><strong>${rows.length}</strong><span>直近120件</span></section><section class="ga4-summary-card"><small>Error</small><strong>${errorCount}</strong><span>level=error</span></section><section class="ga4-summary-card"><small>Warn</small><strong>${warnCount}</strong><span>level=warn</span></section><section class="ga4-summary-card"><small>最新ログ</small><strong>${latest?formatDisplayDate(latest):'未取得'}</strong><span>created_at</span></section></div>${apiLogState.loading&&!rows.length?`<div class="ga4-empty">APIログを読み込み中です。</div>`:''}${!rows.length&&!apiLogState.loading?`<div class="ga4-empty">まだ API ログはありません。</div>`:`<section class="panel table-panel"><table><thead><tr><th>時刻</th><th>Function / Stage</th><th>対象</th><th>内容</th><th>結果</th></tr></thead><tbody>${rows.map(row=>`<tr><td><div class="ga4-field-list"><span>${escapeHtml(formatDisplayDate(row.created_at))}</span><span>request <b>${escapeHtml(row.request_id)}</b></span></div></td><td><div class="ga4-field-list"><span>${statusBadge(row.level,row.level==='error'?'error':row.level==='warn'?'warn':'ok')}</span><span><b>${escapeHtml(row.function_name)}</b></span><span>${escapeHtml(row.stage)}</span></div></td><td><div class="ga4-field-list"><span>client <b>${escapeHtml(row.client_name||'--')}</b></span><span>lp <b>${escapeHtml(row.lp_name||'--')}</b></span><span>actor <b>${escapeHtml(row.actor_email||'--')}</b></span></div></td><td><div class="ga4-field-list"><span>${escapeHtml(row.message)}</span>${row.metadata&&Object.keys(row.metadata).length?`<span><b>${escapeHtml(JSON.stringify(row.metadata))}</b></span>`:''}</div></td><td><div class="ga4-field-list"><span>HTTP <b>${escapeHtml(row.http_method||'--')}</b></span><span>Status <b>${escapeHtml(row.status_code||'--')}</b></span><span>Duration <b>${escapeHtml(row.duration_ms||'--')}</b></span></div></td></tr>`).join('')}</tbody></table></section>`}</div>`
}
function detailContext(active){return `<div class="back" onclick="go('lps')">‹ LP一覧に戻る</div><section class="panel detail-hero"><div class="detail-heading"><div><div class="eyebrow">LP DETAIL / LP-2025-001</div><h1>${selected.name}</h1><p class="page-sub">${selected.client}　｜　公開URL： <b>https://example.com/lp/eyebee</b></p></div><div><button class="secondary" data-action="rollback" disabled title="復元対象の選択・確認手順は未実装です">↶ ロールバック（デモ）</button> <button class="primary" data-action="publish">本番反映へ</button></div></div><div class="detail-meta"><div>ヘルススコア<b><span class="score ${scoreClass(selected.score)}">${selected.score}</span></b></div><div>現在のフェーズ<b>${selected.phase}</b></div><div>最新バージョン<b>v2.4（レビュー中）</b></div><div>次のアクション<b>CTA改善案を確認</b></div></div></section><div class="tabs"><button class="${active==='detail'?'active':''}" onclick="go('detail')">概要</button><button class="${active==='analysis'?'active':''}" onclick="go('analysis')">分析</button><button class="${active==='proposals'?'active':''}" onclick="go('proposals')">改善提案</button><button class="${active==='versions'?'active':''}" onclick="go('versions')">バージョン</button><button>公開履歴</button></div>`}
function detail(){return detailContext('detail')+`<div class="detail-grid"><section class="panel preview"><div class="phone"><small>EYEBEE</small><h3>印象が変わる<br>目元に、私らしさを。</h3><p>目元の悩みに寄り添う<br>自然なデザインをご提案。</p><div class="line-btn">LINEで予約する</div></div></section><section class="panel detail-info"><h2>AIによる作成意図・レビュー観点</h2><p>働く30代女性の「目元の印象を変えたい」という悩みに焦点を当て、安心感と予約への期待感を両立する構成で設計しています。</p><hr><h2>確認してほしいポイント</h2><ul class="checklist"><li>FVの訴求がターゲットの悩みに刺さっているか</li><li>予約CTAがファーストビューで明確か</li><li>実績・口コミが十分な安心材料になっているか</li></ul><div class="actions"><button class="secondary" data-action="rollback" disabled title="復元対象の選択・確認手順は未実装です">差し戻す（デモ）</button><button class="secondary" data-action="approve">条件付き承認</button><button class="primary" data-action="approve">承認する</button></div></section></div>`}
function analysis(){return `<div class="heading-row"><div><div class="eyebrow">PERFORMANCE</div><h1>LP分析</h1><p class="page-sub">eyebee 岡山黒石店｜まつげパーマ LP のパフォーマンス</p></div><button class="secondary">期間：直近30日 ▾</button></div><div class="stat-grid"><div class="panel stat"><small>セッション</small><strong>12,486</strong><span>+18.2%</span></div><div class="panel stat"><small>CV数</small><strong>599</strong><span>+22.0%</span></div><div class="panel stat"><small>CVR</small><strong>4.80%</strong><span>+0.42pt</span></div><div class="panel stat"><small>直帰率</small><strong>38.4%</strong><span>−4.1pt</span></div></div><div class="dashboard-grid"><section class="panel section-card"><h2>CVR 推移</h2><div class="chart"><svg viewBox="0 0 400 210" preserveAspectRatio="none"><path d="M0 160 C45 90,78 180,120 115 S170 142,211 98 S260 145,300 70 S350 105,400 40" fill="none" stroke="#1768f2" stroke-width="4"/></svg></div></section><section class="panel section-card"><h2>流入チャネル</h2><ul class="mini-list"><li><span>Google / Organic</span><b>46.2%</b></li><li><span>Instagram</span><b>28.7%</b></li><li><span>Google広告</span><b>17.4%</b></li><li><span>Direct</span><b>7.7%</b></li></ul></section><section class="panel section-card"><h2>AIインサイト</h2><p>FV到達後の離脱が前週比で改善。予約ボタンのクリック率は高い一方、料金セクションでの離脱が残っています。</p><button class="primary" onclick="go('proposals')">改善提案を見る</button></section></div>`}
function proposals(){return `<div class="heading-row"><div><div class="eyebrow">AI OPTIMIZATION</div><h1>改善提案</h1><p class="page-sub">データとAI分析に基づく、優先度順の改善アクションです。</p></div><button class="secondary">eyebee 岡山黒石店 ▾</button></div><div class="proposal-grid">${[['高','ファーストビューの訴求を明確化','現在のFVは画像の印象が強く、ベネフィットが伝わるまでに時間がかかっています。ファーストビューに悩み直結のコピーを追加します。','予測CVR +0.6pt'],['中','料金セクションの比較を簡潔に','料金表への到達後に離脱が見られます。プラン数を絞り、選びやすい比較表示へ変更します。','予測CVR +0.3pt'],['中','予約CTAを追従表示へ','スマートフォンでのスクロール中にも予約導線を維持し、予約率を高めます。','予測CVR +0.2pt'],['低','口コミカードの視認性を改善','評価・ビフォーアフターの実績を、より短時間で読めるレイアウトにします。','安心感向上']].map((p,i)=>`<section class="panel proposal"><div class="tag">優先度：${p[0]}</div><h3>${p[1]}</h3><p>${p[2]}</p><div class="impact"><span class="tag">${p[3]}</span><button class="primary" data-action="approve">提案を承認</button></div></section>`).join('')}</div>`}
function versions(){return `<div class="heading-row"><div><div class="eyebrow">VERSION CONTROL</div><h1>バージョン管理</h1><p class="page-sub">eyebee 岡山黒石店｜まつげパーマ LP</p></div><button class="primary" data-action="new">＋ 新バージョンを作成</button></div><div class="version-grid">${[['v2.4','最新｜レビュー中','CTAの文言とFVコピーを改善','今日 10:15'],['v2.3','公開中','口コミセクションの見出しを変更','2025/05/18 16:22'],['v2.2','公開履歴','料金プランの表示順を更新','2025/05/08 11:44'],['v2.1','公開履歴','初回公開バージョン','2025/04/26 13:20']].map((v,i)=>`<section class="panel version ${i===0?'current':''}"><div class="version-number">${v[0]}</div><span class="status ${i===0?'review':'live'}">${v[1]}</span><h3>${v[2]}</h3><p class="page-sub">更新：${v[3]}　山田 太郎</p><div class="actions"><button class="secondary">プレビュー</button>${i>0?'<button class="secondary" data-action="rollback" disabled title="復元対象の選択・確認手順は未実装です">この版に戻す（デモ）</button>':'<button class="primary" data-action="publish">本番反映へ</button>'}</div></section>`).join('')}</div>`}
function alerts(){return `<div class="heading-row"><div><div class="eyebrow">MONITORING</div><h1>アラート</h1><p class="page-sub">LPの成果・公開状態・計測に関する異常を監視しています。</p></div><button class="secondary">期間：今週 ▾</button></div><section class="panel">${[['緊急','LPの表示エラーが発生しています','eyebee 岡山北店｜/lp/eyebee','LPの表示を確認し修正する'],['緊急','フォーム送信エラーを検知しました','Resole 田町店｜/contact','フォーム設定・連携を確認する'],['注意','計測タグが停止しています','chacha 給井町店｜GTM-XXXX','タグ設置状況・設定を確認する'],['情報','CVRが先週比で上昇しました','Bianca 銀座店｜+0.8pt','分析レポートを確認する']].map(x=>`<div class="alert-row"><span class="status ${x[0]==='緊急'?'draft':'review'}">${x[0]}</span><div><h3>${x[1]}</h3><p>${x[2]}</p></div><b>${x[3]} →</b><button class="secondary" data-action="other">詳細を確認</button></div>`).join('')}</section>`}
function render(){const views={dashboard,lps:list,detail,analysis,proposals,versions,alerts}; page=location.hash.replace('#','')||'lps'; const detailTabs=['analysis','proposals','versions']; pageEl.innerHTML=(detailTabs.includes(page)?detailContext(page):'')+(views[page]||list)();crumb.innerHTML=`LP管理 <span>/</span> ${({dashboard:'ダッシュボード',lps:'LP一覧',detail:'LP詳細',analysis:'LP詳細 / 分析',proposals:'LP詳細 / 改善提案',versions:'LP詳細 / バージョン管理',alerts:'アラート'})[page]||'LP一覧'}`;document.querySelectorAll('[data-page]').forEach(x=>x.classList.toggle('active',x.dataset.page===page));buttons()}
document.querySelector('#search').addEventListener('input',e=>{if(page!=='lps')return;document.querySelectorAll('tbody tr').forEach(r=>r.style.display=r.textContent.includes(e.target.value)?'':'none')});

// 権限別の対象LP表示（フロント用ダミー挙動）
let viewerRole='internal';
const viewerMode=document.querySelector('#viewerMode');
const lpPicker=document.querySelector('#lpPicker');
const ownClient='株式会社eyebee';
function accessibleLps(){return viewerRole==='client'?lps.filter(lp=>lp.client===ownClient):lps}
function enhancedSyncLpPicker(){
  const rows=currentDashboardRows()
  const choices=viewerRole==='client'?rows.filter(row=>row.client_id===(selectedClientId||rows[0]?.client_id)):rows
  const active=getSelectedDashboardRow()
  if(active) setSelectedFromRow(active)
  lpPicker.innerHTML=choices.length?choices.map(row=>`<option value="${escapeHtml(row.lp_project_id)}">${escapeHtml(row.lp_name)}</option>`).join(''):'<option value="">LPを読み込み中</option>'
  lpPicker.value=active?.lp_project_id||''
  lpPicker.disabled=!choices.length
  const adminListLink=document.querySelector('[data-page="lps"]')
  if(adminListLink) adminListLink.style.display=viewerRole==='client'?'none':''
  const productionLink=document.querySelector('[data-page="production"]')
  if(productionLink) productionLink.style.display=viewerRole==='client'?'none':''
}
function history(){return `<div class="heading-row"><div><div class="eyebrow">PUBLISH HISTORY</div><h1>公開履歴</h1><p class="page-sub">${selected.name} の公開・ロールバック履歴</p></div><button class="primary" data-action="publish">修正実行で本番反映</button></div><section class="panel section-card"><ul class="mini-list"><li><span><b>v2.3 を公開</b><br>CTAと料金セクションを更新</span><b>2025/05/18 16:22</b></li><li><span><b>v2.2 を公開</b><br>料金プランの表示順を更新</span><b>2025/05/08 11:44</b></li><li><span><b>v2.1 を公開</b><br>LP初回公開</span><b>2025/04/26 13:20</b></li></ul></section>`}
function setFunnelChannel(channel){funnelChannel=channel;renderWithDetailMenu()}
function funnel(){const data={all:{label:'すべて',spend:'¥182,400',access:'12,486',cv:'599',detail:'広告流入 7,220 ／ 自然流入 5,266'},meta:{label:'Meta広告',spend:'¥82,400',access:'5,480',cv:'238',detail:'Instagram・Facebook経由'},google:{label:'Google広告',spend:'¥100,000',access:'3,120',cv:'191',detail:'検索広告経由'},instagram:{label:'Instagram',spend:'—',access:'1,840',cv:'72',detail:'オーガニック投稿経由'}}[funnelChannel];return `<section class="panel funnel-panel"><div class="funnel-title"><div><h2>マーケティングファネル</h2><div class="funnel-filter"><span>流入経路</span>${[['all','すべて'],['meta','Meta広告'],['google','Google広告'],['instagram','Instagram']].map(([key,label])=>`<button class="${funnelChannel===key?'active':''}" onclick="setFunnelChannel('${key}')">${label}</button>`).join('')}</div></div><span class="funnel-note">広告媒体連携は後フェーズで実装予定</span></div><div class="funnel-flow"><div class="funnel-stage"><small>広告 / 流入経路</small><strong>${data.label}</strong><div class="client">${data.spend}</div></div><div class="funnel-arrow">→</div><div class="funnel-stage"><small>アクセス数</small><strong>${data.access} <small>sessions</small></strong><div class="client">${data.detail}</div></div><div class="funnel-arrow">→</div><div class="funnel-stage"><small>CV数</small><strong>${data.cv} <small>CV</small></strong><div class="client">CVR ${(Number(data.cv.replace(',',''))/Number(data.access.replace(',',''))*100).toFixed(2)}%</div></div></div></section>`}
reportMonth='2025年5月';
reportMonths=['2025年5月','2025年4月','2025年3月','2025年2月','2025年1月','2024年12月'];
function setReportMonth(month){reportMonth=month;renderWithDetailMenu()}
function monthButtons(){return `<div class="month-bar"><span>表示期間</span>${reportMonths.map(month=>`<button class="${reportMonth===month?'active':''}" onclick="setReportMonth('${month}')">${month.replace('2025年','').replace('2024年','')}</button>`).join('')}</div>`}
function lpMetrics(index){const offset=Math.max(0,reportMonths.indexOf(reportMonth));const traffic=3420+(index*510)-(offset*165);const cv=Math.max(8,Math.round(traffic*(.046-index*.003+offset*.001)));const cvr=(cv/traffic*100).toFixed(2);const trafficChange=offset===0?'+12.4%':`${offset%2===0?'+':'-'}${(3.2+offset*1.1).toFixed(1)}%`;const cvChange=offset===0?'+8.6%':`${offset%2===0?'+':'-'}${(2.4+offset*.9).toFixed(1)}%`;const cvrChange=offset===0?'+0.18pt':`${offset%2===0?'+':'-'}0.${10+offset*3}pt`;return {traffic,cv,cvr,trafficChange,cvChange,cvrChange}}
function metricCell(value,change){return `<b>${value}</b><small class="metric-change ${change.startsWith('-')?'down':''}">前月比 ${change}</small>`}
function lpTable(items,kind){return `<section class="panel lp-category-table"><div class="lp-category-title"><div><span>${kind}</span><h2>${kind}LP一覧</h2></div><b>${items.length} 件</b></div><div class="table-panel"><table><thead><tr><th>LP名 / 訴求</th><th>健全度</th><th>ステータス</th><th>流入数</th><th>CV数</th><th>CVR</th><th>最終更新</th><th></th></tr></thead><tbody>${items.map((lp,index)=>{const metrics=lpMetrics(index+(kind==='求人'?3:0));return `<tr><td><div class="lp-name">${lp.name.split('｜')[1]||lp.name}</div><div class="client">${kind==='求人'?'アイリスト・スタッフ採用':'サービス訴求LP'}</div></td><td><span class="score ${scoreClass(lp.score)}">${lp.score}</span></td><td><span class="status ${statusClass(lp.state||'レビュー中')}">${lp.state||'公開準備'}</span></td><td>${metricCell(metrics.traffic.toLocaleString(),metrics.trafficChange)}</td><td>${metricCell(metrics.cv,metrics.cvChange)}</td><td>${metricCell(metrics.cvr+'%',metrics.cvrChange)}</td><td>${lp.update}</td><td><button class="secondary" data-action="detail" data-name="${lp.dataName||lp.name}">詳細</button></td></tr>`}).join('')}</tbody></table></div></section>`}
function lpVariants(){const acquisition=lps.filter(lp=>lp.client===selected.client&&!lp.name.includes('求人'));const recruit=lps.filter(lp=>lp.client===selected.client&&lp.name.includes('求人'));const recruitItems=recruit.length?recruit:[{name:'求人LP｜アイリスト採用',score:74,state:'レビュー中',phase:'公開準備',owner:'山田',cv:'応募 18件',update:'5/21 13:20',dataName:selected.name}];return `<div class="client-page-label">個別クライアント画面　/　${selected.client}</div><div class="heading-row"><div><div class="eyebrow">LP VARIATIONS</div><h1>LP一覧</h1><p class="page-sub">集客用LPと求人用LPを分けて確認できます。</p></div><span class="tag">${acquisition.length+recruitItems.length} LP</span></div>${monthButtons()}${lpTable(acquisition,'集客')}${lpTable(recruitItems,'求人')}`}
function clientFunnel(title,media,access,cv,color){return `<section class="panel overview-funnel"><div><span class="funnel-kind" style="background:${color}">${title}</span><h2>${title}のマーケティングファネル</h2></div><div class="overview-funnel-flow"><div><small>${media}</small><b>広告配信</b></div><i>→</i><div><small>アクセス数</small><b>${access}</b></div><i>→</i><div><small>CV数</small><b>${cv}</b></div></div></section>`}
function clientHome(){const clientLps=lps.filter(lp=>lp.client===selected.client);const acquisition=clientLps.filter(lp=>!lp.name.includes('求人'));const recruit=clientLps.filter(lp=>lp.name.includes('求人'));const recruitItems=recruit.length?recruit:[{name:'求人LP｜アイリスト採用',score:74,phase:'公開準備',cv:'応募 18件'}];return `<div class="client-page-label">個別クライアント画面　/　${selected.client}</div><div class="heading-row"><div><div class="eyebrow">CLIENT OVERVIEW</div><h1>${selected.client}</h1><p class="page-sub">集客・求人それぞれのLP、広告、成果を確認します。</p></div><button class="secondary" onclick="go('lps')">管理者画面に戻る</button></div><div class="ad-summary-grid"><section class="panel ad-summary"><span>META広告</span><b>¥82,400</b><small>広告費　/　クリック 3,824</small><button onclick="go('meta-ads')">詳細を見る →</button></section><section class="panel ad-summary"><span>Google広告</span><b>¥100,000</b><small>広告費　/　クリック 2,120</small><button onclick="go('google-ads')">詳細を見る →</button></section><section class="panel ad-summary"><span>広告全体CV数</span><b>599</b><small>CVR 4.80%</small><button onclick="go('detail')">LP詳細を見る →</button></section></div>${clientFunnel('集客全体','META広告・Google広告','12,486','599','#1768f2')}${clientFunnel('求人全体','求人媒体・Google広告','3,820','18','#7a54e8')}<section class="panel section-card"><h2>集客LP一覧</h2><div class="client-lp-grid">${acquisition.map(lp=>`<button class="client-lp-card" data-action="detail" data-name="${lp.name}"><span class="score ${scoreClass(lp.score)}">${lp.score}</span><b>${lp.name.split('｜')[1]}</b><small>フェーズ：${lp.phase}　/　CVR ${lp.cv}</small><span>LP詳細を開く →</span></button>`).join('')}</div></section><section class="panel section-card recruit-section"><h2>求人LP一覧</h2><div class="client-lp-grid">${recruitItems.map(lp=>`<button class="client-lp-card" data-action="detail" data-name="${lp.name}"><span class="score ${scoreClass(lp.score)}">${lp.score}</span><b>${lp.name.split('｜')[1]}</b><small>フェーズ：${lp.phase}　/　${lp.cv}</small><span>LP詳細を開く →</span></button>`).join('')}</div></section>`}
let hqEnabled=false;
const stores=[{name:'岡山黒石店',lps:4,meta:'¥82,400',google:'¥100,000',cvr:'4.80%'},{name:'岡山駅西口店',lps:3,meta:'¥64,000',google:'¥76,000',cvr:'3.92%'},{name:'倉敷駅前店',lps:2,meta:'¥42,000',google:'¥51,000',cvr:'3.48%'}];
function hq(){return `<div class="heading-row"><div><div class="eyebrow">HEADQUARTERS</div><h1>本部管理</h1><p class="page-sub">全店舗のLP・広告・成果を横断して管理します。</p></div><button class="primary" data-action="new">＋ 店舗を追加</button></div><div class="stat-grid"><div class="panel stat"><small>管理店舗</small><strong>${stores.length} <small>店舗</small></strong><span>全店表示</span></div><div class="panel stat"><small>全店舗LP数</small><strong>9 <small>件</small></strong><span>集客・求人LPを含む</span></div><div class="panel stat"><small>広告費合計</small><strong>¥415,400</strong><span>今月</span></div><div class="panel stat"><small>全店平均CVR</small><strong>4.12%</strong><span>前月比 +0.2pt</span></div></div><section class="panel hq-table"><div class="hq-head"><span>店舗</span><span>LP数</span><span>META広告</span><span>Google広告</span><span>CVR</span><span></span></div>${stores.map(store=>`<div class="hq-row"><b>${store.name}</b><span>${store.lps} 件</span><span>${store.meta}</span><span>${store.google}</span><b>${store.cvr}</b><button class="secondary" data-action="store">店舗分析を見る</button></div>`).join('')}</section>`}
function settings(){return `<div class="heading-row"><div><div class="eyebrow">SETTINGS</div><h1>設定</h1><p class="page-sub">組織運用にあわせて機能を有効化します。</p></div></div><section class="panel setting-card"><div><h2>本部機能</h2><p>複数店舗のLP・広告・分析を、本部で横断管理できるようにします。</p></div><button class="${hqEnabled?'primary':'secondary'}" data-action="toggle-hq">${hqEnabled?'オン（有効）':'オフ（有効にする）'}</button></section><p class="page-sub">有効にすると、管理者画面に「本部管理」が表示されます。店舗追加と店舗別分析は後フェーズで実装します。</p>`}
function adChannel(channel,spend,clicks,cvr){return `<div class="client-page-label">個別クライアント画面　/　${selected.client}</div><div class="heading-row"><div><div class="eyebrow">${channel.toUpperCase()} ADS</div><h1>${channel}広告</h1><p class="page-sub">${selected.name} に紐づく広告配信状況です。</p></div><span class="tag">広告連携は後フェーズ</span></div><div class="stat-grid"><div class="panel stat"><small>広告費</small><strong>${spend}</strong><span>表示用データ</span></div><div class="panel stat"><small>クリック数</small><strong>${clicks}</strong><span>表示用データ</span></div><div class="panel stat"><small>CV数</small><strong>128</strong><span>表示用データ</span></div><div class="panel stat"><small>CVR</small><strong>${cvr}</strong><span>表示用データ</span></div></div><section class="panel section-card"><h2>キャンペーン一覧</h2><ul class="mini-list"><li><span>キャンペーン：${selected.name.split('｜')[1]} 集客</span><b>配信準備中</b></li><li><span>計測・配信データの連携</span><b>後フェーズで実装</b></li></ul></section>`}
function metaAds(){return adChannel('META', '¥82,400', '3,824', '3.35%')}
function googleAds(){return adChannel('Google', '¥100,000', '2,120', '4.12%')}
function setDetailTab(tab){detailTab=tab;renderWithDetailMenu()}
function setComparisonChannel(channel){comparisonChannel=channel;renderWithDetailMenu()}
function setCompareVersion(version){compareVersion=version;renderWithDetailMenu()}
function applyFocInstructions(){const inputs=document.querySelectorAll('.foc-current-item textarea');const texts=['30代女性が共感しやすい、清潔感のある目元のクローズアップに変更。疲れて見える悩みから自然で上品な印象へ変化する期待感を表現し、初回価格が読みやすい余白を残す。','初回限定5,500円を最も大きく表示。通常価格との差額と「24時間Web予約OK」を添え、特典の期限と予約の簡単さが一目で伝わるデザインにする。','CTA文言を「LINEで空き状況を確認する」に変更。補足に「24時間受付・1分で予約完了」を置き、緑を基調に安心感と押しやすさを持たせる。'];inputs.forEach((input,index)=>input.value=texts[index]||input.value)}
function openVersionPreview(version){const data={v2_4:{status:'レビュー中',title:'印象が変わる目元に、ヨサヨナ',sub:'CTA文言とFVコピーを改善',price:'初回 5,500円',date:'2025/05/20 10:15'},v2_3:{status:'公開中',title:'疲れて見える目元に、ヨサヨナ',sub:'口コミセクションの見出しを変更',price:'初回 5,900円',date:'2025/05/18 16:22'},v2_2:{status:'公開履歴',title:'まつげパーマで理想の目元へ',sub:'料金プランの表示順を変更',price:'初回 5,900円',date:'2025/05/08 11:44'},v2_1:{status:'公開履歴',title:'自然な目元を叶えるサロン',sub:'初回公開バージョン',price:'初回 6,200円',date:'2025/04/26 13:20'}}[version.replace('.','_')];const modal=document.createElement('div');modal.className='version-modal';modal.innerHTML=`<div class="version-modal-backdrop" onclick="closeVersionPreview()"></div><section class="version-modal-card"><button class="version-modal-close" onclick="closeVersionPreview()">×</button><header><span>${data.status}</span><h3>${version} ｜ ${selected.name}</h3><p>${data.sub}<br>更新・公開日時：${data.date}</p></header><div class="version-modal-preview"><div class="version-modal-phone"><em>EYEBEE</em><div class="version-modal-photo"></div><h4>${data.title}</h4><p>自信で輝く印象へ</p><b>${data.price}</b><button>LINEで予約する</button></div></div><footer><button class="secondary" onclick="closeVersionPreview()">閉じる</button>${version!=='v2.4'?`<button class="primary" onclick="closeVersionPreview();notice('ロールバックを予約しました。現在のバージョンは保持されています。')">このバージョンへロールバック</button>`:''}</footer></section>`;document.body.appendChild(modal)}
function closeVersionPreview(){document.querySelector('.version-modal')?.remove()}
function openGtmSettings(){const modal=document.createElement('div');modal.className='gtm-modal';modal.innerHTML=`<div class="gtm-backdrop" onclick="closeGtmSettings()"></div><section class="gtm-modal-card"><button class="gtm-close" onclick="closeGtmSettings()">×</button><header><span>共通設定</span><h3>Google Tag Manager（GTM）設定</h3><p>GTMコンテナIDを保存すると、このクライアントの集客LP・求人LPへ共通タグを設置できる状態になります。</p></header><div class="gtm-body"><label>GTMコンテナID<input class="gtm-input" value="${gtmContainerId}" placeholder="GTM-XXXXXXX"></label><small>例：GTM-ABC1234</small><div class="gtm-status"><b>タグ設置状態</b><span>保存後、公開済みLPと今後作成するLPに共通タグを自動設置</span></div><p class="gtm-note">※ 現在はフロントモックです。実装フェーズではGTMの埋め込みコードを各LPのheadへ配置します。</p></div><footer><button class="secondary" onclick="closeGtmSettings()">キャンセル</button><button class="primary" onclick="saveGtmSettings()">GTM IDを保存する</button></footer></section>`;document.body.appendChild(modal)}
function closeGtmSettings(){document.querySelector('.gtm-modal')?.remove()}
function saveGtmSettings(){const input=document.querySelector('.gtm-input');gtmContainerId=input?.value.trim()||gtmContainerId;closeGtmSettings();notice(`${gtmContainerId} を保存しました。対象LPへGTMタグを設置できる状態です。`)}
function openAppealDialog(){const modal=document.createElement('div');modal.className='appeal-modal';modal.innerHTML=`<div class="appeal-backdrop" onclick="closeAppealDialog()"></div><section class="appeal-modal-card"><button class="appeal-close" onclick="closeAppealDialog()">×</button><header><span>NEW APPEAL LP</span><h3>新しい訴求を試す</h3><p>既存LPをベースに複製し、Codexと壁打ちしながら異なる訴求のLPを作成します。</p></header><div class="appeal-modes"><div><b>マクロ：訴求を変えたLPを追加</b><small>ターゲット・悩み・価値提案を変え、新しいLPを検証</small></div><i>＋</i><div><b>ミクロ：LP詳細で継続改善</b><small>FOC・構成・ライティングを改善し、成果を高める</small></div></div><div class="appeal-body"><label>ベースにするLP<select class="appeal-base"><option>${selected.name}</option><option>eyebee 岡山黒石店｜眉毛スタイリング</option><option>eyebee 岡山黒石店｜初回キャンペーン</option></select></label><div class="appeal-chat"><div class="appeal-message ai"><b>Codex</b><p>現在のLPは「自然で上品な目元」を訴求しています。新しいLPでは、どのターゲット・悩み・価値を試したいですか？</p></div><label>検証したい訴求<textarea class="appeal-input" placeholder="例：仕事帰りの30代女性に向け、短時間で印象を変えられることを訴求したい">忙しい30代女性へ、短時間でも自然に垢抜ける目元を訴求したい</textarea></label><div class="appeal-message ai appeal-response"><b>Codexの訴求案</b><p>「仕事帰りの60分で、明日の印象を変える。」を主訴求にします。時間のなさを解決する価値を先に伝え、初回予約の手軽さへつなげる構成が有効です。</p></div><button class="secondary appeal-refine" onclick="refineAppeal()">この内容で訴求案を更新</button></div></div><footer><button class="secondary" onclick="closeAppealDialog()">キャンセル</button><button class="primary" onclick="createAppealLp()">この訴求でLPを複製して作成</button></footer></section>`;document.body.appendChild(modal)}
function closeAppealDialog(){document.querySelector('.appeal-modal')?.remove()}
function refineAppeal(){const input=document.querySelector('.appeal-input')?.value.trim()||'新しい訴求';const response=document.querySelector('.appeal-response p');if(response)response.textContent=`「${input}」を軸に、悩み → 得られる変化 → 予約の手軽さの順で伝える訴求案に更新しました。既存LPの成果データを引き継いで比較できます。`}
function createAppealLp(){const base=document.querySelector('.appeal-base')?.value||selected.name;closeAppealDialog();notice(`「${base}」をベースに、新しい訴求LPの複製作成を開始しました。`)}
function setAnalysisPeriod(period){analysisPeriod=period;renderWithDetailMenu()}
function setAnalysisChannel(channel){analysisChannel=channel;renderWithDetailMenu()}
function detailTabContent(){
  if(detailTab==='compare'){
    const historical={
      'v2.3':{headline:'疲れて見える目元に、ヨサヨナ',sub:'自信で輝く印象へ',cta:'LINEで予約する',published:'2025/04/18',fv:'FVコピーを「目元の印象改善」へ変更',ctaChange:'CTAを予約導線へ集約',price:'料金プランを3段階で表示'},
      'v2.2':{headline:'まつげパーマで理想の目元へ',sub:'初回限定クーポン実施中',cta:'空き状況を確認',published:'2025/03/12',fv:'訴求をまつげパーマ中心へ変更',ctaChange:'CTA文言を「空き状況を確認」に変更',price:'料金比較表を追加'},
      'v2.1':{headline:'自然な目元を叶えるサロン',sub:'岡山黒石店',cta:'ご予約はこちら',published:'2025/02/01',fv:'ブランド紹介を中心に掲載',ctaChange:'予約ボタンをフッターに追加',price:'価格情報をメニュー内に掲載'}
    }[compareVersion];
    return `<div class="version-selectors"><div><span>現在のバージョン</span><strong>v2.4 ｜ ${selected.name}</strong><small>レビュー中・作成日 2025/05/20</small></div><label>比較する過去バージョン<select onchange="setCompareVersion(this.value)"><option value="v2.3" ${compareVersion==='v2.3'?'selected':''}>v2.3 ｜ ${selected.name}</option><option value="v2.2" ${compareVersion==='v2.2'?'selected':''}>v2.2 ｜ ${selected.name}</option><option value="v2.1" ${compareVersion==='v2.1'?'selected':''}>v2.1 ｜ ${selected.name}</option></select><small>公開日：${historical.published}</small></label></div><div class="version-preview-grid"><section class="version-preview current"><header><span>現在のバージョン</span><b>v2.4</b><small>${selected.name}</small></header><div class="lp-phone-preview current"><em>EYEBEE</em><div class="preview-photo current-photo"></div><h3>印象が変わる<br>目元に、ヨサヨナ</h3><p>自信で輝く印象へ</p><div class="preview-prices"><span>初回<br><b>5,500</b>円</span><span>通常<br><b>6,900</b>円</span></div><button>LINEで予約する</button></div></section><section class="version-preview"><header><span>過去のバージョン</span><b>${compareVersion}</b><small>${selected.name}</small></header><div class="lp-phone-preview previous"><em>EYEBEE</em><div class="preview-photo old-photo"></div><h3>${historical.headline}</h3><p>${historical.sub}</p><div class="preview-prices old"><span>初回限定<br><b>5,900</b>円</span></div><button>${historical.cta}</button></div></section></div><section class="change-points"><div><h3>主な変更点</h3><span>${compareVersion} → v2.4</span></div><table><thead><tr><th>変更箇所</th><th>過去バージョン</th><th>現在のバージョン</th></tr></thead><tbody><tr><td>ファーストビュー</td><td>${historical.fv}</td><td>悩み訴求とベネフィットを明確化</td></tr><tr><td>料金・プラン</td><td>${historical.price}</td><td>選びやすい3プランに整理</td></tr><tr><td>CTA導線</td><td>${historical.ctaChange}</td><td>各セクションに予約CTAを配置</td></tr></tbody></table></section><section class="compare-source"><div><h3>流入経路別の数値差分</h3><small>比較対象期間：各バージョン公開後30日</small></div><div class="compare-toolbar"><button class="${comparisonChannel==='all'?'active':''}" onclick="setComparisonChannel('all')">すべて</button><button class="${comparisonChannel==='meta'?'active':''}" onclick="setComparisonChannel('meta')">Meta広告</button><button class="${comparisonChannel==='google'?'active':''}" onclick="setComparisonChannel('google')">Google広告</button><button class="${comparisonChannel==='instagram'?'active':''}" onclick="setComparisonChannel('instagram')">Instagram</button></div><div class="compare-source-results"><span>${comparisonChannel==='all'?'全流入':comparisonChannel==='meta'?'Meta広告':comparisonChannel==='google'?'Google広告':'Instagram'}</span><b>CVR +0.38pt</b><small>CV数 +84 / 流入数 +1,376</small></div></section>`;
  }
  if(detailTab==='analysis'){const values=analysisPeriod==='公開後7日'?['2,840','121','4.26%']:analysisPeriod==='公開後90日'?['31,294','1,486','4.75%']:analysisPeriod==='公開後すべて'?['48,612','2,298','4.73%']:['12,486','599','4.80%'];const channel={all:['すべて','12,486','599','4.80%'],meta:['Meta広告','5,480','238','4.34%'],google:['Google広告','3,120','191','6.12%'],instagram:['Instagram','1,840','72','3.91%']}[analysisChannel];return `<div class="analysis-head"><div><span>GA4連携データ</span><small>最終取得：2025/05/21 10:30</small></div><select onchange="setAnalysisPeriod(this.value)"><option ${analysisPeriod==='公開後7日'?'selected':''}>公開後7日</option><option ${analysisPeriod==='公開後30日'?'selected':''}>公開後30日</option><option ${analysisPeriod==='公開後90日'?'selected':''}>公開後90日</option><option ${analysisPeriod==='公開後すべて'?'selected':''}>公開後すべて</option></select></div><div class="analysis-channel"><span>流入経路</span><button class="${analysisChannel==='all'?'active':''}" onclick="setAnalysisChannel('all')">すべて</button><button class="${analysisChannel==='meta'?'active':''}" onclick="setAnalysisChannel('meta')">Meta広告</button><button class="${analysisChannel==='google'?'active':''}" onclick="setAnalysisChannel('google')">Google広告</button><button class="${analysisChannel==='instagram'?'active':''}" onclick="setAnalysisChannel('instagram')">Instagram</button></div><div class="analysis-metrics"><div><small>セッション</small><b>${values[0]}</b><span>前期間比 +18.2%</span></div><div><small>CV数</small><b>${values[1]}</b><span>前期間比 +22.0%</span></div><div><small>CVR</small><b>${values[2]}</b><span>前期間比 +0.42pt</span></div><div><small>直帰率</small><b>38.4%</b><span>前期間比 -4.1pt</span></div></div><section class="analysis-section"><h3>流入経路別KPI</h3><table><thead><tr><th>経路</th><th>流入数</th><th>CV数</th><th>CVR</th><th>CPA</th></tr></thead><tbody><tr class="${analysisChannel==='all'||analysisChannel==='meta'?'highlight':''}"><td>Meta広告</td><td>5,480</td><td>238</td><td>4.34%</td><td>¥346</td></tr><tr class="${analysisChannel==='all'||analysisChannel==='google'?'highlight':''}"><td>Google広告</td><td>3,120</td><td>191</td><td>6.12%</td><td>¥524</td></tr><tr class="${analysisChannel==='all'||analysisChannel==='instagram'?'highlight':''}"><td>Instagram</td><td>1,840</td><td>72</td><td>3.91%</td><td>—</td></tr></tbody></table></section><section class="analysis-section"><h3>LP内ファネル</h3><div class="lp-funnel-steps"><div><b>12,486</b><span>LP表示</span></div><i>→</i><div><b>9,422</b><span>50%スクロール</span></div><i>→</i><div><b>1,736</b><span>CTAクリック</span></div><i>→</i><div><b>599</b><span>CV完了</span></div></div></section><section class="analysis-section split"><div><h3>セクション別離脱</h3><ul><li>ファーストビュー <b>12.8%</b></li><li>料金プラン <b class="attention">31.4%</b></li><li>口コミ・実績 <b>8.6%</b></li><li>フォーム <b class="attention">22.1%</b></li></ul></div><div><h3>バージョン改善効果</h3><p>v2.3 → v2.4<br><b>CVR +0.38pt / CV数 +84</b><br>比較可能なサンプル数：十分</p></div></section><section class="fact-ai"><span>AIによる事実ベースの分析</span><p>GA4イベントデータでは、料金プラン到達後の離脱率が31.4%と最も高く、予約開始までの遷移率は18.6%です。Meta広告は流入量、Google広告はCVRが優位です。料金プラン比較とCTA導線が次の改善対象です。</p></section>`;}
  if(detailTab==='foc'){
    if(focStage==='request') return `<section class="foc-intro"><div><span>FOC IMPROVEMENT</span><h3>現在の重要要素を見ながら、改善指示を送る</h3><p>ファーストビュー・オファー・CTAの現在の表示を確認し、要素ごとにCodexへ変更内容を依頼します。</p></div><b>想定所要：10〜15分</b></section><section class="foc-request"><div class="foc-current-list"><article class="foc-current-item"><header><span>01</span><div><small>現在の表示</small><h4>ファーストビュー</h4></div></header><div class="foc-current-visual current-fv"><div><em>EYEBEE</em><h3>疲れて見える<br>目元に、ヨサヨナ</h3><p>自信で輝く印象へ</p><b>初回 5,500円</b></div></div><label>この画像をどう変えますか？<textarea placeholder="例：まつげの仕上がりが分かる写真にしたい。初回限定価格も見やすくしたい。">悩みに寄り添う、やわらかく清潔感のある印象にしたい</textarea></label></article><article class="foc-current-item"><header><span>02</span><div><small>現在の表示</small><h4>オファー</h4></div></header><div class="foc-current-visual current-offer"><strong>初回限定</strong><b>まつげパーマ<br><em>5,500円</em></b><small>通常 6,900円</small></div><label>このオファーをどう変えますか？<textarea placeholder="例：通常価格との差額と、期間限定であることを分かりやすくしたい。">初回価格のお得さと予約しやすさをもっと目立たせたい</textarea></label></article><article class="foc-current-item"><header><span>03</span><div><small>現在の表示</small><h4>CTA</h4></div></header><div class="foc-current-visual current-cta"><span>初めての方も安心</span><button>LINEで予約する</button><small>24時間受付</small></div><label>このCTAをどう変えますか？<textarea placeholder="例：ボタンを押した後に何ができるか分かる文言にしたい。">空き状況を確認できることが伝わる文言にしたい</textarea></label></article></div><div class="foc-request-footer"><small>3つの指示をまとめて送ると、Codexが各要素の画像改善案を生成します。</small><button class="primary" data-action="generate-foc">3つの改善案を生成する</button></div></section>`;
    if(focStage==='preview') return `<section class="foc-intro preview"><div><span>FOC IMPROVEMENT / GENERATED</span><h3>3つの改善案を生成しました</h3><p>現在のLPに適用する前に、変更内容と仮プレビューを確認してください。</p></div><b>仮バージョン v2.5-foc</b></section><section class="foc-generated"><article><header><span>01</span><div><small>ファーストビュー画像</small><h4>悩み訴求を強めたメインビジュアル</h4></div><button class="secondary">再生成</button></header><div class="foc-visual fv"><div><em>EYEBEE</em><h3>疲れて見える<br>目元に、ヨサヨナ</h3><p>初回限定 5,500円</p></div></div><p>柔らかい表情と目元のクローズアップで、ターゲットの悩みを直感的に伝える構成です。</p></article><article><header><span>02</span><div><small>オファー</small><h4>初回特典を中心にした価格訴求</h4></div><button class="secondary">再生成</button></header><div class="foc-visual offer"><strong>初回限定</strong><b>まつげパーマ<br><em>5,500円</em></b><small>通常 6,900円 / 24時間Web予約OK</small></div><p>比較しやすい料金表示に変更し、初回価格と予約の手軽さを同時に伝えます。</p></article><article><header><span>03</span><div><small>CTA</small><h4>予約への心理的負担を下げるCTA</h4></div><button class="secondary">再生成</button></header><div class="foc-visual cta"><span>当日の空き状況も確認できます</span><button>LINEで空き状況を確認する</button><small>24時間受付・1分で予約完了</small></div><p>「予約する」よりも次の行動をイメージしやすい表現に変更します。</p></article></section><section class="foc-publish"><div><b>公開前の確認</b><p>内容が問題なければ、現在のURLのまま新しいバージョンとして公開します。</p></div><div><button class="secondary">仮URLを開く</button><button class="primary" data-action="publish-foc">OK：改善版を公開する</button></div></section>`;
    return `<section class="foc-intro complete"><div><span>FOC IMPROVEMENT / PUBLISHED</span><h3>FOC改善版 v2.5 を公開しました</h3><p>URLは変更されていません。変更前のv2.4は公開履歴からいつでも確認・ロールバックできます。</p></div><b>公開済み</b></section>`;
  }
  if(detailTab==='general'){
    if(generalStage==='request') return `<section class="general-improvement"><header><span>GENERAL IMPROVEMENT</span><h3>総合改善を依頼する</h3><p>FOC・構成・ライティング改善に含まれない変更を、自由なプロンプトでCodexへ依頼します。</p></header><div class="general-context"><b>参照するコンテキスト</b><span>現在のLP：v2.4</span><span>GA4・LP内イベント</span><span>過去の改善履歴</span><span>ブランド・クライアント情報</span></div><label>改善したい内容<textarea placeholder="例：予約フォームを2ステップに変更し、予約完了後にLINE登録も促したい。あわせて店舗アクセス情報を見やすくしたい。">フォーム入力の負担を減らし、予約完了後のLINE登録までスムーズにつなげたい</textarea></label><div class="general-examples"><b>依頼例</b><button>フォーム・予約導線を変える</button><button>外部ツールと連携する</button><button>ページ全体のデザインを調整する</button></div><footer><small>Codexが影響範囲を整理し、実行計画と仮版を作成します。</small><button class="primary" data-action="generate-general">実行計画を作成する</button></footer></section>`;
    if(generalStage==='preview') return `<section class="general-improvement general-preview"><header><span>GENERAL IMPROVEMENT / PLAN</span><h3>総合改善の実行計画</h3><p>依頼内容をもとに、予約フォームと完了後導線をまとめて改善します。</p></header><div class="general-plan"><article><b>変更対象</b><ul><li>予約フォーム：入力項目を段階表示へ変更</li><li>完了画面：LINE登録CTAを追加</li><li>アクセス情報：地図・営業時間を見やすく整理</li></ul></article><article><b>根拠・影響</b><p>フォーム離脱率22.1%を優先改善します。既存のLP URL・CV計測設定・公開履歴は維持されます。</p></article></div><code>https://preview.example.com/lp/eyebee/v2.5-general</code><footer><small>仮バージョン v2.5-general</small><div><button class="secondary">仮URLを開く</button><button class="primary" data-action="publish-general">確認済み：公開する</button></div></footer></section>`;
    return `<section class="general-improvement general-published"><header><span>GENERAL IMPROVEMENT / PUBLISHED</span><h3>総合改善版 v2.5 を公開しました</h3><p>URLは変更されていません。フォーム・完了後導線・アクセス情報の更新内容は、バージョン管理と公開履歴に保存されています。</p></header></section>`;
  }
  if(detailTab==='structure'||detailTab==='writing'){
    const structure=detailTab==='structure';
    const type=structure?'構成改善':'ライティング改善'; const stage=structure?structureStage:writingStage; const approveAction=structure?'approve-structure':'approve-writing'; const publishAction=structure?'publish-structure':'publish-writing';
    const title=structure?'料金プランの前に「選ばれる理由」セクションを追加する':'料金・口コミセクションで、価値が伝わる言葉に整える';
    const description=structure?'情報の並び順を見直し、新たに「選ばれる理由」と「施術の流れ」を追加します。料金到達前に価値を理解できる構成に変えます。':'ファーストビュー・オファー・CTAには触れず、料金や口コミ、安心材料の伝え方だけを改善します。';
    const items=structure?'<li>ファーストビューの直後に「選ばれる理由」を追加</li><li>料金プランの前に「施術の流れ」を追加</li><li>口コミセクションをCTAの前へ移動</li>':'<li>料金説明を「価格」から「選べる理由」へ書き換え</li><li>口コミ見出しを、変化が伝わる表現へ変更</li><li>予約前の不安を解消する安心材料を追記</li>';
    const sectionChoices='';
    if(stage==='proposal') return `<section class="improvement-axis"><span>${type.toUpperCase()} / AI PROPOSAL</span><h3>${title}</h3><p>${description}</p><div class="axis-detail"><div><b>変更内容</b><ul>${items}</ul></div><div><b>根拠</b><p>${structure?'料金セクションでの離脱率31.4%を改善するため、比較前に価値を伝える順序にします。':'FVの直帰率12.8%とCTAクリック率15.2%をもとに、理解負荷を下げる表現にします。'}</p></div></div>${sectionChoices}<div class="axis-footer"><span>予測CVR改善：${structure?'+0.4pt':'+0.2pt'}</span><button class="primary" data-action="${approveAction}">この改善案を承認して生成する</button></div></section>`;
    if(stage==='preview') return `<section class="improvement-axis preview-ready"><span>${type.toUpperCase()} / PREVIEW</span><h3>${type}版を生成しました</h3><p>仮URLで、${structure?'セクションの順序と追加要素':'変更後のコピーと訴求'}を確認してください。問題がなければ同じURLのまま公開します。</p><code>https://preview.example.com/lp/eyebee/v2.5-${structure?'structure':'writing'}</code><div class="axis-footer"><span>仮バージョン v2.5</span><div><button class="secondary">仮URLを開く</button><button class="primary" data-action="${publishAction}">確認済み：公開する</button></div></div></section>`;
    return `<section class="improvement-axis published"><span>${type.toUpperCase()} / PUBLISHED</span><h3>${type}版 v2.5 を公開しました</h3><p>公開URLは変更されていません。以前のバージョンは公開履歴から確認・ロールバックできます。</p></section>`;
  }
  if(detailTab==='proposals'){
    if(improvementStage==='proposal') return `<section class="proposal-flow"><span>分析データに基づく改善提案</span><h3>料金セクションの比較を簡潔にする</h3><p>料金セクションから予約開始までの遷移率18.6%を改善するため、プラン数を絞り、最適プランを明示します。予測CVR改善：+0.3pt</p><button class="primary" data-action="approve-improvement">改善案を承認して生成する</button></section>`;
    if(improvementStage==='preview') return `<section class="proposal-flow preview-ready"><span>改善版を生成しました</span><h3>仮URLで確認してください</h3><p>改善版 v2.5 を生成しました。内容に問題がなければ、既存URLのまま新バージョンとして公開します。</p><code>https://preview.example.com/lp/eyebee/v2.5</code><div><button class="secondary">仮URLを開く</button><button class="primary" data-action="publish-improvement">確認済み：公開する</button></div></section>`;
    return `<section class="proposal-flow published"><span>公開完了</span><h3>v2.5 を公開しました</h3><p>公開URLは変更されていません。v2.4 は公開履歴に保存されています。</p><code>https://example.com/lp/eyebee</code></section>`;
  }
  if(detailTab==='versions') return `<section class="versions-table-wrap"><div class="versions-table-head"><div><h3>バージョン一覧</h3><small>LP名と通し番号で管理。公開済みバージョンはいつでも確認・ロールバックできます。</small></div><span>全4バージョン</span></div><table class="versions-table"><thead><tr><th>バージョン</th><th>LP名</th><th>ステータス</th><th>主な変更内容</th><th>更新・公開日時</th><th>操作</th></tr></thead><tbody><tr class="current"><td><b>v2.4</b></td><td>${selected.name}</td><td><span class="version-status review">レビュー中</span></td><td>CTA文言とFVコピーを改善</td><td>2025/05/20 10:15</td><td><button class="secondary" onclick="openVersionPreview('v2.4')">プレビュー</button></td></tr><tr><td><b>v2.3</b></td><td>${selected.name}</td><td><span class="version-status live">公開中</span></td><td>口コミセクションの見出しを変更</td><td>2025/05/18 16:22</td><td><button class="secondary" onclick="openVersionPreview('v2.3')">プレビュー</button><button class="text-rollback" data-action="rollback" disabled title="復元対象の選択・確認手順は未実装です">ロールバック（デモ）</button></td></tr><tr><td><b>v2.2</b></td><td>${selected.name}</td><td><span class="version-status history">公開履歴</span></td><td>料金プランの表示順を変更</td><td>2025/05/08 11:44</td><td><button class="secondary" onclick="openVersionPreview('v2.2')">プレビュー</button><button class="text-rollback" data-action="rollback" disabled title="復元対象の選択・確認手順は未実装です">ロールバック（デモ）</button></td></tr><tr><td><b>v2.1</b></td><td>${selected.name}</td><td><span class="version-status history">公開履歴</span></td><td>初回公開バージョン</td><td>2025/04/26 13:20</td><td><button class="secondary" onclick="openVersionPreview('v2.1')">プレビュー</button><button class="text-rollback" data-action="rollback" disabled title="復元対象の選択・確認手順は未実装です">ロールバック（デモ）</button></td></tr></tbody></table></section>`;
  if(detailTab==='history') return `<div class="tab-content-grid"><section><h3>v2.3 を公開</h3><p>2025/05/18 16:22　CTAと料金セクションを更新しました。</p></section><section><h3>v2.2 を公開</h3><p>2025/05/08 11:44　料金プランの表示順を更新しました。</p></section></div>`;
  return '';
}
function detailTools(){return `<section class="detail-tabs-panel"><div class="detail-tabs"><button class="${detailTab==='overview'?'active':''}" onclick="setDetailTab('overview')">概要</button><button class="${detailTab==='compare'?'active':''}" onclick="setDetailTab('compare')">比較</button><button class="${detailTab==='analysis'?'active':''}" onclick="setDetailTab('analysis')">分析</button><button class="${detailTab==='foc'?'active foc-tab':''}" onclick="setDetailTab('foc')">FOC改善</button><button class="${detailTab==='structure'?'active':''}" onclick="setDetailTab('structure')">構成改善</button><button class="${detailTab==='writing'?'active':''}" onclick="setDetailTab('writing')">ライティング改善</button><button class="${detailTab==='general'?'active general-tab':''}" onclick="setDetailTab('general')">総合改善</button><button class="${detailTab==='versions'?'active':''}" onclick="setDetailTab('versions')">バージョン管理</button></div>${detailTabContent()}</section>`}
const productionItems=[
  {id:1,name:'chacha 給井町店｜脱毛LP',client:'株式会社chacha',phase:'ワイヤーフレーム作成',owner:'佐藤 花子',progress:42,due:'5/29',next:'FVコピーを確認'},
  {id:2,name:'eyebee 岡山黒石店｜初回限定キャンペーン',client:'株式会社eyebee',phase:'デザイン制作',owner:'山田 太郎',progress:68,due:'5/27',next:'デザイン初稿をレビュー'},
  {id:3,name:'Resole 田町店｜リニューアル',client:'株式会社Resole',phase:'ヒアリング・素材回収',owner:'田中 美咲',progress:18,due:'5/31',next:'素材回収を依頼'},
];
var clientListFilter='all';
function setClientListFilter(value){clientListFilter=value;renderWithDetailMenu()}
function list(){const clientNames=[...new Set(lps.map(lp=>lp.client))];const clients=clientNames.map(name=>{const clientLps=lps.filter(lp=>lp.client===name);const average=Math.round(clientLps.reduce((sum,lp)=>sum+lp.score,0)/clientLps.length);return {name,lpCount:clientLps.length,average,live:clientLps.filter(lp=>lp.state==='公開中').length,owner:clientLps[0].owner,update:clientLps[0].update}});return `<div class="heading-row"><div><div class="eyebrow">ADMIN / CLIENT MANAGEMENT</div><h1>クライアント一覧</h1><p class="page-sub">クライアントのLP運用状況を確認し、個別クライアント画面を開きます。</p></div><button class="primary" data-action="lp-add-copy">＋ LP追加</button></div><div class="toolbar"><button class="filter-btn active">すべて ${clients.length}</button><button class="filter-btn">要確認 2</button><button class="filter-btn">稼働中 ${clients.length}</button></div><section class="panel table-panel"><table><thead><tr><th>クライアント名</th><th>運用LP数</th><th>平均健全度</th><th>公開中LP</th><th>担当者</th><th>最終更新</th><th></th></tr></thead><tbody>${clients.map(client=>`<tr class="row-link"><td><button class="client-open client-name" data-action="open-client" data-client="${client.name}">${client.name}<span>個別クライアント画面を開く →</span></button></td><td><b>${client.lpCount} 件</b></td><td><span class="score ${scoreClass(client.average)}">${client.average}</span></td><td>${client.live} 件</td><td><div class="person"><span class="avatar">${client.owner.slice(0,1)}</span>${client.owner}</div></td><td>${client.update}</td><td>›</td></tr>`).join('')}</tbody></table><div class="pagination"><span>${clients.length} クライアントを表示</span></div></section>`}
function production(){return `<div class="heading-row"><div><div class="eyebrow">LP PRODUCTION</div><h1>新規LP制作一覧</h1><p class="page-sub">新規LPの制作進捗を管理する画面です。</p></div><span class="tag">機能実装は後フェーズ</span></div><div class="stat-grid"><div class="panel stat"><small>制作中</small><strong>${productionItems.length} <small>件</small></strong><span>今週公開予定 1件</span></div><div class="panel stat"><small>レビュー待ち</small><strong>1 <small>件</small></strong><span>設計済み</span></div><div class="panel stat"><small>素材待ち</small><strong>1 <small>件</small></strong><span>設計済み</span></div><div class="panel stat"><small>平均進捗</small><strong>${Math.round(productionItems.reduce((sum,item)=>sum+item.progress,0)/productionItems.length)}%</strong><span>表示用データ</span></div></div><section class="panel production-panel"><div class="production-head"><span>LP / クライアント</span><span>現在の工程</span><span>担当者</span><span>進捗</span><span>期限</span><span>次アクション</span></div>${productionItems.map(item=>`<div class="production-row"><div><b>${item.name}</b><small>${item.client}</small></div><div><span class="tag">${item.phase}</span></div><div>${item.owner}</div><div><b>${item.progress}%</b><div class="bar"><i style="width:${item.progress}%"></i></div></div><div>${item.due}</div><div>${item.next}</div></div>`).join('')}</section>`}
function initialProductionLegacy(){return `<div class="client-page-label">個別クライアント画面　/　${selected.client}</div><div class="heading-row"><div><div class="eyebrow">INITIAL LP PRODUCTION</div><h1>初期LP制作</h1><p class="page-sub">ベースのLPテンプレートをもとに、ヒアリングからクライアント確認までを一元管理します。</p></div><button class="secondary" onclick="go('initial-settings')">ベースLPを設定</button></div><section class="panel template-source"><div><span>BASE TEMPLATE</span><h2>eyebee サロン集客LPテンプレート</h2><p>GitHub：github.com/eyebee/lp-website　/　フォルダ：/templates/salon-acquisition</p></div><div><b>ベースLP</b><small>このテンプレートを複製して制作します</small></div></section><section class="initial-workflow"><article class="done"><i>1</i><div><b>テンプレートを複製</b><small>ベースLPテンプレートをクライアント用に作成</small></div><span>完了</span></article><article class="active"><i>2</i><div><b>ヒアリングGPTsを提出</b><small>クライアントがGPTsで回答し、提出</small></div><span>提出待ち</span></article><article><i>3</i><div><b>担当者がLP制作</b><small>提出内容をもとにコピー・構成を作成</small></div><span>未着手</span></article><article><i>4</i><div><b>重要画像を個別生成</b><small>FV・オファー・CTAの画像を生成</small></div><span>未着手</span></article><article><i>5</i><div><b>クライアント確認</b><small>プレビューURLで確認・承認</small></div><span>未着手</span></article></section><div class="initial-work-grid"><section class="panel hearing-management"><header><div><span>CLIENT HEARING</span><h3>ヒアリングGPTsの管理</h3></div><button class="secondary" data-action="send-hearing-gpt">GPTsを案内</button></header><div class="hearing-state"><span>クライアント提出状況</span><b>未提出</b><small>依頼送信後、クライアントはGPTsの回答結果をここへ提出します。</small></div><div class="hearing-deliverable"><b>提出される内容</b><span>サービス内容 / ターゲット / 強み / 競合 / 画像素材 / CV目的</span></div><button class="primary" data-action="review-hearing">提出内容を確認してLP制作へ進む</button></section><section class="panel production-work"><span>INTERNAL PRODUCTION</span><h3>担当者のLP制作</h3><ul><li>ヒアリング内容から訴求・構成・コピーを反映</li><li>テンプレートのセクションをクライアント用に編集</li><li>GTM・CV設定を引き継ぎ</li></ul><div><b>担当：山田 太郎</b><small>着手条件：ヒアリングGPTs提出済み</small></div></section></div><section class="panel initial-assets"><header><div><span>FOCUSED IMAGE GENERATION</span><h3>重要3要素の画像生成</h3><p>LP全体とは別に、成果へ影響するFV・オファー・CTAを個別に生成します。</p></div><button class="primary" data-action="generate-initial-assets">画像を生成する</button></header><div><article><b>01</b><h4>ファーストビュー</h4><p>メインビジュアル・悩み訴求・初回価格</p><span>生成待ち</span></article><article><b>02</b><h4>オファー</h4><p>特典・価格・期限が伝わる画像</p><span>生成待ち</span></article><article><b>03</b><h4>CTA</h4><p>予約行動を促すボタン・補足画像</p><span>生成待ち</span></article></div></section><section class="panel initial-preview"><div><span>CLIENT PREVIEW</span><h3>クライアント確認用プレビュー</h3><p>制作完了後は、仮URLでLPを確認してもらい、承認後に公開します。</p><code>https://preview.example.com/eyebee/initial-lp</code></div><div><span>ステータス：制作前</span><button class="secondary" data-action="send-initial-preview">プレビューを送信</button></div></section>`}
function parseClientNotes(notes){
  try{const value=JSON.parse(notes||'{}');if(value&&typeof value==='object'&&!Array.isArray(value))return value}catch{}
  return {memo:String(notes||'')}
}
async function loadCustomerInfo(){
  const id=getSelectedDashboardRow()?.client_id,auth=currentAuth()
  if(!id||!auth.supabase||customerState.records[id]||customerState.loading[id]||customerState.errors[id])return
  customerState.loading[id]=true
  try{
    const {data,error}=await auth.supabase.from('clients').select('id,name,slug,notes,updated_at').eq('id',id).single()
    if(error)throw error
    customerState.records[id]=data
  }catch(error){customerState.errors[id]=error.message}
  finally{customerState.loading[id]=false;if(page==='customer-info'&&getSelectedDashboardRow()?.client_id===id)renderWithDetailMenu()}
}
function registeredCustomerInfo(){
  const row=getSelectedDashboardRow(),id=row?.client_id,record=customerState.records[id]
  if(!record){setTimeout(loadCustomerInfo,0);return `<h1>顧客情報</h1><section class="panel section-card">${escapeHtml(customerState.errors[id]||dashboardState.error||'顧客情報を読み込んでいます。')}${customerState.errors[id]?'<button class="secondary" data-action="customer-retry">再読込</button>':''}</section>`}
  const notes=parseClientNotes(record.notes),readOnly=!currentAuth().isAdmin,busy=customerState.saving[id]
  return `<div class="client-page-label">個別クライアント画面 / ${escapeHtml(record.name)}</div><h1>顧客情報</h1><p class="page-sub">クライアント登録時の情報です。同じクライアントのLPで共有します。</p><section class="panel section-card"><div class="ga4-field-list"><label>クライアント名<input data-customer="name" value="${escapeHtml(record.name)}" ${readOnly||busy?'disabled':''} maxlength="200"></label><label>URL名<input readonly value="${escapeHtml(record.slug)}"></label><label>担当者<input data-customer="contact" value="${escapeHtml(notes.contact||'')}" ${readOnly||busy?'disabled':''} maxlength="200"></label><label>メールアドレス<input type="email" data-customer="email" value="${escapeHtml(notes.email||'')}" ${readOnly||busy?'disabled':''} maxlength="320"></label><label>共有メモ<textarea data-customer="memo" ${readOnly||busy?'disabled':''} maxlength="10000">${escapeHtml(notes.memo||'')}</textarea></label><span>最終更新 ${escapeHtml(formatDisplayDate(record.updated_at))}</span>${customerState.errors[id]?`<p role="alert">${escapeHtml(customerState.errors[id])}</p>`:''}${readOnly?'<p>編集は管理者が行えます。</p>':`<button class="primary" data-action="customer-save" ${busy?'disabled':''}>${busy?'保存中…':'顧客情報を保存'}</button>`}</div></section>`
}
async function saveCustomerInfo(){
  const auth=currentAuth(),id=getSelectedDashboardRow()?.client_id,record=customerState.records[id]
  if(!auth.isAdmin||!record||customerState.saving[id])return
  const input=key=>document.querySelector(`[data-customer="${key}"]`)
  const name=input('name').value.trim(),email=input('email').value.trim()
  if(!name){notice('クライアント名を入力してください。');return}
  if(!input('email').checkValidity()){notice('メールアドレスを確認してください。');return}
  const notes={...parseClientNotes(record.notes),contact:input('contact').value.trim(),email,memo:input('memo').value.trim()}
  customerState.saving[id]=true;customerState.errors[id]=''
  document.querySelector('[data-action="customer-save"]').disabled=true
  document.querySelector('[data-action="customer-save"]').textContent='保存中…'
  try{
    const {data,error}=await auth.supabase.from('clients').update({name,notes:JSON.stringify(notes)}).eq('id',id).eq('updated_at',record.updated_at).select('id,name,slug,notes,updated_at').maybeSingle()
    if(error)throw error
    if(!data)throw new Error('他の操作で更新されました。再読込して内容を確認してください。')
    customerState.records[id]=data
    await loadDashboardData(true)
    notice('顧客情報を保存しました。')
  }catch(error){customerState.errors[id]=error.message;notice('保存できませんでした。入力内容を確認してください。')}
  finally{customerState.saving[id]=false;if(page==='customer-info'&&getSelectedDashboardRow()?.client_id===id){
    if(customerState.errors[id]){const button=document.querySelector('[data-action="customer-save"]');if(button){button.disabled=false;button.textContent='顧客情報を保存'}notice(customerState.errors[id])}
    else renderWithDetailMenu()
  }}
}
function operationalAlerts(){
  const alerts=[]
  const latest=new Map()
  for(const job of dashboardState.recentJobs||[]){const key=job.lp_project_id+':'+job.job_type;if(!latest.has(key))latest.set(key,job)}
  for(const row of currentDashboardRows()){
    if(row.latest_sync_status==='failed')alerts.push({row,title:'GA4同期失敗',body:row.latest_sync_error_message||'GA4接続・閲覧権限を確認してください。',target:'ga4-admin'})
    else if(row.ga4_connection_status!=='configured')alerts.push({row,title:'GA4設定を確認',body:'GA4の接続設定が完了していません。',target:'google-setup'})
    for(const job of latest.values())if(job.lp_project_id===row.lp_project_id&&job.status==='failed')alerts.push({row,title:`処理失敗：${job.job_type}`,body:job.error_message||'ジョブの失敗理由をLP詳細で確認してください。',target:job.job_type==='propose_improvements'?'proposals':'execution',job})
  }
  return alerts
}
function registeredAlerts(){
  const items=operationalAlerts()
  return `<div class="heading-row"><div><h1>アラート</h1><p class="page-sub">登録情報・最新GA4同期・直近500ジョブの種別ごとの最新失敗を表示します。ページ表示時と更新ボタンで取得します。LP表示・フォーム・タグの常時監視は未対応です。</p></div><button class="secondary" data-action="dashboard-refresh">更新</button></div>${dashboardState.error?`<p role="alert">${escapeHtml(dashboardState.error)}</p>`:''}<section class="panel section-card">${dashboardState.loading?'読み込み中…':items.length?items.map(item=>`<div class="alert-row"><div><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.row.client_name)} / ${escapeHtml(item.row.lp_name)}</p><p>${escapeHtml(item.body)}</p>${item.job?`<small>job ${escapeHtml(item.job.id.slice(0,8))} / ${escapeHtml(formatDisplayDate(item.job.updated_at))}</small>`:''}</div><button class="secondary" data-action="alert-open" data-lp-id="${escapeHtml(item.row.lp_project_id)}" data-target="${item.target}">確認する</button></div>`).join(''):'確認対象のアラートはありません。'}</section>`
}
function operationalSettings(){
  return `<h1>設定</h1><p class="page-sub">利用できる設定を選んでください。GA4・GTMはLPごとに設定します。</p><section class="panel section-card"><div class="ga4-actions"><button class="primary" onclick="go('lps')">クライアント・LPを選ぶ</button>${currentAuth().isAdmin?`<button class="secondary" onclick="go('client-onboarding')">クライアント追加</button><button class="secondary" onclick="go('ga4-admin')">GA4接続確認</button><button class="secondary" onclick="go('user-settings')">ユーザー設定</button><button class="secondary" onclick="go('api-logs')">APIログ</button>`:''}</div></section><section class="panel section-card"><h2>準備中の機能</h2><p>本部管理は店舗階層・権限・集計の要件確認後に実装します。</p><button class="secondary" onclick="go('hq')">本部管理（デモ）を見る</button></section>`
}
function renderMenuDemo(content,key){
  if(!demoMenus[key])return content
  return `<section class="panel section-card" role="status"><h2>この画面は（デモ）です</h2><p>${escapeHtml(demoMenus[key])}</p><p>表示内容は見本です。保存・送信・生成・公開は実行できません。</p></section><fieldset disabled style="border:0;padding:0;margin:0;min-width:0">${content}</fieldset>`
}
function initialSettings(){
  const row=getSelectedDashboardRow()
  if(!row)return `<h1>初期設定</h1><section class="panel section-card">${escapeHtml(dashboardState.error||'登録済みLPを読み込んでいます。')}</section>`
  return `<div class="client-page-label">個別クライアント画面 / ${escapeHtml(row.client_name)}</div><div class="heading-row"><div><div class="eyebrow">INITIAL SETUP</div><h1>初期設定</h1><p class="page-sub">選択中のLPの登録情報を確認し、GA4・GTMの計測設定へ進みます。</p></div></div><section class="panel base-lp-settings"><header><div><span>REGISTERED LP</span><h2>${escapeHtml(row.lp_name)}</h2><p>登録済みの情報です。右上の対象LPを切り替えると表示も切り替わります。</p></div><span class="base-status">登録済み</span></header><div class="base-settings-grid"><label>GitHubリポジトリ<input readonly value="https://github.com/designdecathlete-stack/dec-site"></label><label>公開ブランチ<input readonly value="main"></label><label class="wide">対象フォルダ<input readonly value="${escapeHtml(row.folder_path)}"></label><label class="wide">公開URL<input readonly value="${escapeHtml(row.public_url||'未登録')}"></label></div><section class="base-lp-detected"><b>登録したLP</b><div><span>LP</span><strong>${escapeHtml(row.lp_name)}</strong><small>GA4・GTMの接続状況は「GA4・GTM自動設定」で確認できます。</small></div></section><footer><small>Googleと接続し、このLPのURLを対象に計測を設定します。</small><button class="primary" onclick="openGoogleSetup()">GA4・GTM自動設定へ</button></footer></section>`
}
function setInitialPhase(phase){initialPhase=phase;renderWithDetailMenu()}
function initialPhaseContentLegacy(){
  if(initialPhase===1)return `<section class="phase-panel"><header><span>PHASE 1</span><h2>テンプレートを複製</h2><p>ベースLPテンプレートのプレビューから、今回の制作に使うテンプレートを選択します。</p></header><div class="template-choice-grid"><article class="selected"><div class="template-mini"><b>EYEBEE</b><h3>自然で上品な<br>目元に</h3><button>LINEで予約</button></div><div><h3>サロン集客LPテンプレート</h3><p>サービス訴求・料金・口コミ・予約CTAを含む標準テンプレート</p><span>選択中</span></div></article><article><div class="template-mini recruit"><b>EYEBEE RECRUIT</b><h3>好きな仕事を<br>もっと自由に</h3><button>応募する</button></div><div><h3>求人LPテンプレート</h3><p>募集要項・働き方・スタッフ紹介を含む求人向けテンプレート</p><span>選択する</span></div></article></div><footer><small>選択したテンプレートは、初期設定のベースLPとして保存されます。</small><button class="primary" data-action="select-template">このテンプレートを複製</button></footer></section>`;
  if(initialPhase===2)return `<section class="phase-panel"><header><span>PHASE 2</span><h2>ヒアリングGPTsを案内・確認</h2><p>業種に合わせたヒアリングGPTsのURLと送信用フォーマットをクライアントへ送り、回答結果を提出してもらいます。</p></header><section class="hearing-url"><div><b>業種：美容室・アイラッシュサロン</b><code>https://chatgpt.com/g/g-hearing-beauty-lp</code><small>ヒアリングGPTs URL</small></div><button class="secondary" data-action="copy-hearing-format">送信用フォーマットをコピー</button></section><section class="client-submission"><div><span>クライアント提出通知</span><h3>eyebee 岡山黒石店：ヒアリング回答を提出しました</h3><p>提出日時：2025/05/21 14:20　/　サービス・ターゲット・強み・競合・画像素材・CV目的</p></div><button class="primary" data-action="confirm-hearing">提出内容を確認する</button></section><section class="hearing-summary"><h3>提出内容の要約</h3><div><b>ターゲット</b><span>30代女性／仕事帰りに通いたい／自然な目元を求める</span></div><div><b>CV目的</b><span>LINE登録 → 空き状況確認 → 予約完了</span></div></section></section>`;
  if(initialPhase===3)return `<section class="phase-panel"><header><span>PHASE 3</span><h2>ヒアリングデータからLPを制作</h2><p>提出された情報を4つに切り分け、制作担当が内容を整理したうえでLPを生成します。</p></header><div class="production-info-grid"><article><span>01</span><h3>基本情報</h3><p>店舗名、サービス、料金、所在地、営業時間、CV目的</p><b>整理済み</b></article><article><span>02</span><h3>デザイントンマナ</h3><p>色、写真の雰囲気、フォント、ブランドらしさ、避ける表現</p><b>整理済み</b></article><article><span>03</span><h3>コンセプト</h3><p>ターゲットの悩み、提供価値、差別化、LPで伝える約束</p><b>確認待ち</b></article><article><span>04</span><h3>原稿</h3><p>FV、サービス説明、料金、口コミ、FAQ、CTAの原稿案</p><b>作成中</b></article></div><section class="lp-generation-summary"><div><b>CodexによるLP生成</b><p>4つの情報をもとに、選択したテンプレートへコピー・構成・設定を反映します。</p></div><button class="primary" data-action="generate-initial-lp">整理した情報でLPを生成</button></section></section>`;
  if(initialPhase===4)return `<section class="phase-panel"><header><span>PHASE 4</span><h2>FOCを個別に画像生成</h2><p>LP全体とは別に、成果へ大きく影響するファーストビュー・オファー・CTAを個別に生成します。</p></header><div class="initial-foc-grid"><article><div class="initial-foc-preview fv"><b>EYEBEE</b><h3>疲れて見える<br>目元に、ヨサヨナ</h3></div><h3>ファーストビュー</h3><p>メインビジュアル・悩み訴求・初回価格</p><button class="secondary" data-action="generate-initial-assets">画像を生成</button></article><article><div class="initial-foc-preview offer"><b>初回限定</b><strong>5,500円</strong></div><h3>オファー</h3><p>特典・価格・期限が伝わる画像</p><button class="secondary" data-action="generate-initial-assets">画像を生成</button></article><article><div class="initial-foc-preview cta"><b>LINEで空き状況を確認</b></div><h3>CTA</h3><p>予約行動を促すボタン・補足画像</p><button class="secondary" data-action="generate-initial-assets">画像を生成</button></article></div><footer class="phase-footer"><small>各要素の生成結果は、LPの仮版へ反映されます。</small><button class="primary" data-action="issue-client-preview">確認用URLを発行する</button></footer></section>`;
  return `<section class="phase-panel"><header><span>PHASE 5</span><h2>クライアントにプレビューを送付</h2><p>制作したLPの確認用URLを発行し、クライアントの確認・承認後に公開します。</p></header><section class="preview-issue"><div><b>確認用プレビューURL</b><code>https://preview.example.com/eyebee/initial-lp</code><small>有効期限：2025/05/28 23:59　/　閲覧パスワード設定済み</small></div><button class="secondary">URLをコピー</button></section><section class="preview-checklist"><h3>送付前チェック</h3><label><input type="checkbox" checked> FOC（FV・オファー・CTA）の画像を反映済み</label><label><input type="checkbox" checked> GTM・CV設定を確認済み</label><label><input type="checkbox"> クライアント承認を取得</label></section><footer class="phase-footer"><small>承認後、公開URLへ反映し、ベースLPとして登録します。</small><button class="primary" data-action="send-initial-preview">クライアントへ確認依頼を送信</button></footer></section>`;
}
function initialProductionLegacyCompact(){const phases=['テンプレート複製','ヒアリングGPTs','LPを制作','FOC画像生成','クライアント確認'];return `<div class="client-page-label">個別クライアント画面　/　${selected.client}</div><div class="heading-row"><div><div class="eyebrow">INITIAL LP PRODUCTION</div><h1>初期LP制作</h1><p class="page-sub">フェーズごとに必要な作業だけを進めます。</p></div><button class="secondary" onclick="go('initial-settings')">ベースLPを設定</button></div><nav class="initial-phase-nav">${phases.map((label,index)=>`<button class="${initialPhase===index+1?'active':''}" onclick="setInitialPhase(${index+1})"><i>${index+1}</i>${label}</button>`).join('')}</nav>${initialPhaseContent()}`}
function openInitialTemplatePreview(type){const recruit=type==='recruit';const modal=document.createElement('div');modal.className='initial-template-modal';modal.innerHTML=`<div class="initial-template-backdrop" onclick="closeInitialTemplatePreview()"></div><section class="initial-template-card"><button onclick="closeInitialTemplatePreview()">×</button><header><span>TEMPLATE PREVIEW</span><h3>${recruit?'求人LP':'サロン集客LP'}テンプレート</h3><p>テンプレートのスマホ表示イメージです。</p></header><div class="initial-template-phone ${recruit?'recruit':''}"><b>${recruit?'EYEBEE RECRUIT':'EYEBEE'}</b><div class="initial-template-photo"></div><h4>${recruit?'好きな仕事を、もっと自由に':'自然で上品な目元に、私らしさを。'}</h4><p>${recruit?'アイリスト募集中':'初回限定 5,500円'}</p><button>${recruit?'応募する':'LINEで予約する'}</button></div><footer><button class="secondary" onclick="closeInitialTemplatePreview()">閉じる</button><button class="primary" onclick="closeInitialTemplatePreview();setInitialPhase(2)">このテンプレートを選択</button></footer></section>`;document.body.appendChild(modal)}
function closeInitialTemplatePreview(){document.querySelector('.initial-template-modal')?.remove()}
function customerInfo(){return `<div class="client-page-label">個別クライアント画面　/　${selected.client}</div><div class="heading-row"><div><div class="eyebrow">CUSTOMER INFORMATION</div><h1>顧客情報</h1><p class="page-sub">ヒアリングGPTsから取得・整理した、LP制作と改善に利用する顧客情報です。</p></div><button class="secondary" onclick="go('initial-production')">初期LP制作を開く</button></div><section class="customer-source"><span>Hearing GPTs 提出データ</span><b>最終更新：2025/05/21 14:20</b></section><div class="customer-info-grid"><section><h3>基本情報</h3><dl><dt>店舗名</dt><dd>eyebee 岡山黒石店</dd><dt>サービス</dt><dd>まつげパーマ・眉毛スタイリング</dd><dt>CV目的</dt><dd>LINE登録 → 予約完了</dd></dl></section><section><h3>ターゲット・課題</h3><dl><dt>主なターゲット</dt><dd>30代女性／仕事帰り／自然な仕上がり志向</dd><dt>悩み</dt><dd>疲れて見える目元、メイク時短</dd><dt>競合との差</dt><dd>丁寧なカウンセリング・持続力</dd></dl></section><section><h3>デザイン・ブランド</h3><dl><dt>トンマナ</dt><dd>清潔感・やわらかい・上品</dd><dt>使用カラー</dt><dd>アイボリー／ブラウン／グリーン</dd><dt>避ける表現</dt><dd>過度な煽り・派手なカラー</dd></dl></section><section><h3>LP制作メモ</h3><dl><dt>コンセプト</dt><dd>忙しい毎日に、自信の持てる目元を</dd><dt>訴求</dt><dd>初回限定・短時間・自然な仕上がり</dd><dt>素材</dt><dd>店内写真／施術写真／口コミ</dd></dl></section></div>`}
function initialPhaseContentLegacyCompact(){
  if(initialPhase===1)return `<section class="phase-panel"><header><span>PHASE 1</span><h2>テンプレートを複製</h2><p>テンプレートのプレビューを確認して、今回の制作に使うLPを選択します。</p></header><div class="template-choice-grid"><article class="selected"><div class="template-mini"><b>EYEBEE</b><h3>自然で上品な<br>目元に</h3><button>LINEで予約</button></div><div><h3>サロン集客LPテンプレート</h3><p>サービス訴求・料金・口コミ・予約CTAを含む標準テンプレート</p><div><button class="secondary" onclick="openInitialTemplatePreview('acquisition')">プレビュー</button><span>選択中</span></div></div></article><article><div class="template-mini recruit"><b>EYEBEE RECRUIT</b><h3>好きな仕事を<br>もっと自由に</h3><button>応募する</button></div><div><h3>求人LPテンプレート</h3><p>募集要項・働き方・スタッフ紹介を含む求人向けテンプレート</p><div><button class="secondary" onclick="openInitialTemplatePreview('recruit')">プレビュー</button><span>選択する</span></div></div></article></div><footer><small>選択したテンプレートは、初期設定のベースLPとして保存されます。</small><button class="primary" data-action="select-template">このテンプレートを複製</button></footer></section>`;
  if(initialPhase===2)return `<section class="phase-panel"><header><span>PHASE 2</span><h2>ヒアリングGPTsを案内・確認</h2><p>業種に合わせたヒアリングGPTsのURLと送信用フォーマットをクライアントへ送り、回答結果を提出してもらいます。</p></header><section class="hearing-url"><div><b>業種：美容室・アイラッシュサロン</b><code>https://chatgpt.com/g/g-hearing-beauty-lp</code><small>ヒアリングGPTs URL</small></div><button class="secondary" data-action="copy-hearing-format">送信用フォーマットをコピー</button></section><section class="client-submission"><div><span>クライアント提出通知</span><h3>eyebee 岡山黒石店：ヒアリング回答を提出しました</h3><p>提出日時：2025/05/21 14:20　/　サービス・ターゲット・強み・競合・画像素材・CV目的</p></div><button class="primary" data-action="confirm-hearing">提出内容を確認する</button></section><section class="hearing-summary"><h3>提出内容の要約</h3><div><b>ターゲット</b><span>30代女性／仕事帰りに通いたい／自然な目元を求める</span></div><div><b>CV目的</b><span>LINE登録 → 空き状況確認 → 予約完了</span></div></section></section>`;
  if(initialPhase===3)return `<section class="phase-panel"><header><span>PHASE 3</span><h2>ヒアリングデータからLPを制作</h2><p>提出された情報を4つに切り分け、制作担当が内容を整理したうえでLPを生成します。</p></header><div class="production-info-grid"><article><span>01</span><h3>基本情報</h3><p>店舗名、サービス、料金、所在地、営業時間、CV目的</p><b>整理済み</b></article><article><span>02</span><h3>デザイントンマナ</h3><p>色、写真の雰囲気、フォント、ブランドらしさ、避ける表現</p><b>整理済み</b></article><article><span>03</span><h3>コンセプト</h3><p>ターゲットの悩み、提供価値、差別化、LPで伝える約束</p><b>確認待ち</b></article><article><span>04</span><h3>原稿</h3><p>FV、サービス説明、料金、口コミ、FAQ、CTAの原稿案</p><b>作成中</b></article></div><section class="lp-generation-summary"><div><b>CodexによるLP生成</b><p>4つの情報をもとに、選択したテンプレートへコピー・構成・設定を反映します。</p></div><button class="primary" data-action="generate-initial-lp">整理した情報でLPを生成</button></section></section>`;
  if(initialPhase===4)return `<section class="phase-panel"><header><span>PHASE 4</span><h2>FOCを個別に画像生成</h2><p>取得した顧客情報を初期値として、各要素の画像生成指示を編集しながら作成します。</p></header><div class="initial-foc-stack"><article><div class="initial-foc-phone fv"><b>EYEBEE</b><h3>疲れて見える<br>目元に、ヨサヨナ</h3><small>初回 5,500円</small></div><div><span>01　ファーストビュー</span><h3>メインビジュアルを生成</h3><label>画像生成の指示文<textarea>30代女性が共感しやすい、清潔感のある目元のクローズアップ。疲れて見える悩みから、自然で上品な印象へ変化する期待感を表現。初回価格を読みやすく表示する。</textarea></label><button class="primary" data-action="generate-initial-assets">この画像を生成</button></div></article><article><div class="initial-foc-phone offer"><b>初回限定</b><strong>5,500円</strong><small>通常 6,900円</small></div><div><span>02　オファー</span><h3>特典・価格画像を生成</h3><label>画像生成の指示文<textarea>初回限定5,500円を最も大きく表示。通常価格との差額と、24時間Web予約OKを添える。清潔感のあるアイボリーとブラウンを基調に、お得さが一目で伝わるデザイン。</textarea></label><button class="primary" data-action="generate-initial-assets">この画像を生成</button></div></article><article><div class="initial-foc-phone cta"><b>LINEで<br>空き状況を確認</b><small>24時間受付</small></div><div><span>03　CTA</span><h3>予約導線画像を生成</h3><label>画像生成の指示文<textarea>CTA文言は「LINEで空き状況を確認する」。24時間受付・1分で予約完了を補足。ブランドカラーのグリーンを使い、予約前の不安を減らす優しいデザイン。</textarea></label><button class="primary" data-action="generate-initial-assets">この画像を生成</button></div></article></div><footer class="phase-footer"><small>生成結果は個別に確認・再生成でき、LP仮版へ反映されます。</small><button class="primary" data-action="issue-client-preview">確認用URLを発行する</button></footer></section>`;
  if(initialPhase===5)return `<section class="phase-panel"><header><span>PHASE 5</span><h2>クライアントにプレビューを送付</h2><p>確認用URLを発行し、クライアントのフィードバックをAIへ渡して修正できます。</p></header><section class="preview-issue"><div><b>確認用プレビューURL</b><code>https://preview.example.com/eyebee/initial-lp</code><small>有効期限：2025/05/28 23:59　/　閲覧パスワード設定済み</small></div><button class="secondary">URLをコピー</button></section><section class="client-ai-revision"><div><span>CLIENT FEEDBACK → AI</span><h3>クライアントの修正依頼をAIへ送る</h3><p>クライアントから受け取ったコメントを入力すると、影響範囲を整理して修正案を作成します。</p></div><textarea placeholder="例：ファーストビューの写真をもう少し明るくしたい。料金の説明をわかりやすくしたい。">料金プランの違いを、初めての人にも分かりやすくしてほしい</textarea><button class="primary" data-action="send-client-revision">AIへ修正依頼を送る</button></section><footer class="phase-footer"><small>クライアントの確認完了後、公開準備へ進みます。</small><button class="primary" data-action="prepare-publish">公開準備へ進む</button></footer></section>`;
  return `<section class="phase-panel"><header><span>PHASE 6</span><h2>公開準備</h2><p>GTM・インデックス設定・公開チェックシートを確認して、問題なければ公開します。</p></header><section class="publish-prep-grid"><label>GTMコンテナID<input value="${gtmContainerId}" placeholder="GTM-XXXXXXX"></label><label class="noindex-toggle"><input type="checkbox"> 公開後も noindex を維持する</label><section><h3>公開チェックシート</h3><label><input type="checkbox" checked> スマホ表示・リンク・フォームを確認</label><label><input type="checkbox" checked> GTM・CV計測を確認</label><label><input type="checkbox" checked> クライアント確認を取得</label><label><input type="checkbox"> 公開URL・noindex設定を最終確認</label></section></section><footer class="phase-footer"><small>公開すると、初期LPがベースLPとして登録されます。</small><button class="primary" data-action="publish-initial">公開する</button></footer></section>`;
}
function initialProduction(){const phases=['テンプレート複製','ヒアリングGPTs','LPを制作','FOC画像生成','クライアント確認','公開準備'];return `<div class="client-page-label">個別クライアント画面　/　${selected.client}</div><div class="heading-row"><div><div class="eyebrow">INITIAL LP PRODUCTION</div><h1>初期LP制作</h1><p class="page-sub">フェーズごとに必要な作業だけを進めます。</p></div><button class="secondary" onclick="go('initial-settings')">ベースLPを設定</button></div><nav class="initial-phase-nav six">${phases.map((label,index)=>`<button class="${initialPhase===index+1?'active':''}" onclick="setInitialPhase(${index+1})"><i>${index+1}</i>${label}</button>`).join('')}</nav>${initialPhaseContent()}`}
function bindProductionActions(){}
function renderWithDetailMenu(){
  const auth=currentAuth();
  const views={dashboard,production,lps:list,'ga4-admin':ga4Admin,'api-logs':apiLogsAdmin,client:clientHome,detail,analysis,proposals,versions,history,'initial-production':initialProduction,'customer-info':registeredCustomerInfo,'initial-settings':initialSettings,'lp-variants':lpVariants,'meta-ads':metaAds,'google-ads':googleAds,alerts:registeredAlerts,hq,settings:operationalSettings};
  page=location.hash.replace('#','')||'lps';
  if((page==='ga4-admin'||page==='api-logs')&&!auth.isAdmin){
    page='dashboard';
    location.hash='dashboard';
  }
  pageEl.innerHTML=renderMenuDemo((views[page]||list)(),page);
  if(page==='dashboard') loadDashboardData();
  if(page==='ga4-admin') loadGa4AdminData();
  if(page==='api-logs') loadApiLogData();
  if(page==='lp-variants'){
    const lpHeading=pageEl.querySelector('.heading-row');if(lpHeading)lpHeading.insertAdjacentHTML('beforeend','<button class="primary new-appeal" onclick="openAppealDialog()">＋ 新しい訴求を試す</button>');
    pageEl.querySelectorAll('.lp-category-title > b').forEach(count=>count.insertAdjacentHTML('afterend','<button class="secondary common-settings" onclick="openGtmSettings()">共通設定</button>'));
    pageEl.querySelectorAll('.lp-category-table').forEach((table,tableIndex)=>table.querySelectorAll('tbody tr').forEach((row,rowIndex)=>{const cvCell=row.children[4];const cvType=tableIndex===1?'応募完了':['LINE登録','ホットペッパー遷移','予約完了'][rowIndex%3];if(cvCell){cvCell.insertAdjacentHTML('beforeend',`<small class="cv-kind">CV：${cvType}</small>`);}}));
    pageEl.querySelectorAll('.lp-category-table thead th:nth-child(5)').forEach(th=>th.insertAdjacentHTML('beforeend','<small class="cv-type-head">CV種別</small>'));
  }
  if(page==='detail'){
    const back=pageEl.querySelector('.back');
    if(back) back.onclick=()=>go('lp-variants');
    const heroActions=pageEl.querySelector('.detail-heading > div:last-child');
    if(heroActions) heroActions.insertAdjacentHTML('afterbegin','<button class="secondary" onclick="setDetailTab(\'history\')">公開履歴</button> ');
    const grid=pageEl.querySelector('.detail-grid');
    if(grid){ grid.insertAdjacentHTML('beforebegin',funnel()+detailTools()); grid.style.display=detailTab==='overview'?'':'none'; }
    if(detailTab==='compare'){const source=pageEl.querySelector('.compare-source');if(source)source.insertAdjacentHTML('afterend',`<section class="version-metrics"><div class="version-metrics-head"><div><h3>数値比較</h3><small>比較対象期間：各バージョン公開後30日</small></div><span>${compareVersion} → v2.4</span></div><table><thead><tr><th>指標</th><th>${compareVersion}</th><th>v2.4（現在）</th><th>差分</th></tr></thead><tbody><tr><td>流入数</td><td>11,110</td><td>12,486</td><td class="up">+1,376（+12.4%）</td></tr><tr><td>CV数</td><td>515</td><td>599</td><td class="up">+84（+16.3%）</td></tr><tr><td>CVR</td><td>4.42%</td><td>4.80%</td><td class="up">+0.38pt</td></tr><tr><td>CTAクリック率</td><td>13.9%</td><td>15.2%</td><td class="up">+1.3pt</td></tr><tr><td>直帰率</td><td>42.5%</td><td>38.4%</td><td class="down">-4.1pt</td></tr></tbody></table></section>`);}
    if(detailTab==='analysis'){const insight=pageEl.querySelector('.fact-ai'),head=pageEl.querySelector('.analysis-head');if(insight&&head)head.insertAdjacentElement('afterend',insight);}
    if(detailTab==='foc'&&focStage==='request'){const list=pageEl.querySelector('.foc-current-list');if(list)list.insertAdjacentHTML('beforebegin',`<section class="foc-ai-plan"><header><div><span>AI ANALYSIS → FOC IMPROVEMENT</span><h3>データに基づくFOC改善提案</h3><p>GA4の実績とLP内イベントをもとに、改善優先度と画像生成用の指示文を作成しました。</p></div><button class="secondary" data-action="apply-foc-instructions">指示文を反映</button></header><div class="foc-ai-grid"><article><b>01　ファーストビュー画像</b><p><strong>根拠：</strong>FV離脱率は12.8%。Meta広告の流入は全体の44%を占める一方、初回10秒以内の離脱が多いため、悩みと変化を画像で即時に伝える必要があります。</p><code>30代女性が共感しやすい、清潔感のある目元のクローズアップ。疲れて見える悩みから、自然で上品な印象へ変化する期待感を表現。余白を残し、初回価格が読みやすい構図。</code></article><article><b>02　オファー</b><p><strong>根拠：</strong>料金プラン到達後の離脱率は31.4%で最も高い状態です。初回価格と通常価格の違い、予約の手軽さを一画面で理解できる必要があります。</p><code>初回限定5,500円を最も大きく表示。通常価格との差額と「24時間Web予約OK」を添え、特典の期限と予約の簡単さが一目で伝わるデザイン。</code></article><article><b>03　CTA</b><p><strong>根拠：</strong>CTAクリック率は15.2%ですが、クリック後のフォーム離脱は22.1%です。「予約」より先に空き状況を確認できる安心感を伝えることで心理的負担を下げます。</p><code>CTA文言は「LINEで空き状況を確認する」。補足に「24時間受付・1分で予約完了」を置き、緑を基調に安心感と押しやすさを持たせる。</code></article></div></section>`);}
  }
  const labels={dashboard:'管理者画面 / ダッシュボード',production:'新規LP制作一覧',lps:'管理者画面 / クライアント一覧','ga4-admin':'管理者画面 / GA4接続確認','api-logs':'管理者画面 / APIログ',client:'個別クライアント画面 / 概要',detail:'LP詳細', 'initial-production':'個別クライアント画面 / 初期LP制作','customer-info':'個別クライアント画面 / 顧客情報','initial-settings':'個別クライアント画面 / 初期設定','lp-variants':'個別クライアント画面 / LP一覧','meta-ads':'個別クライアント画面 / META広告','google-ads':'個別クライアント画面 / Google広告',analysis:'LP詳細 / 分析',proposals:'LP詳細 / 改善提案',versions:'LP詳細 / バージョン管理',history:'LP詳細 / 公開履歴',alerts:'管理者画面 / アラート',hq:'管理者画面 / 本部管理',settings:'管理者画面 / 設定'};
  crumb.innerHTML=`LP管理 <span>/</span> ${(page==='mcp-connections'?'AI・MCP接続':labels[page])||labels.lps}${demoMenus[page]?'（デモ）':''}`;
  document.querySelectorAll('[data-page]').forEach(link=>link.classList.toggle('active',link.dataset.page===page));
  document.querySelectorAll('[data-detail-page]').forEach(link=>link.classList.toggle('active',link.dataset.detailPage===page));
  const adminPages=['mcp-connections','google-setup','client-onboarding','dashboard','lps','ga4-admin','api-logs','alerts','production','hq','settings'];
  document.querySelector('.nav').classList.toggle('page-mode-hidden',!adminPages.includes(page));
  document.querySelector('.detail-nav').classList.toggle('page-mode-hidden',adminPages.includes(page));
  document.querySelector('.lp-select').classList.toggle('page-mode-hidden',adminPages.includes(page));
  document.querySelector('.hq-nav-link').classList.toggle('page-mode-hidden',!hqEnabled);
  const ga4AdminLink=document.querySelector('[data-page="ga4-admin"]');
  if(ga4AdminLink) ga4AdminLink.style.display=auth.isAdmin&&viewerRole!=='client'?'':'none';
  const apiLogLink=document.querySelector('[data-page="api-logs"]');
  if(apiLogLink) apiLogLink.style.display=auth.isAdmin&&viewerRole!=='client'?'':'none';
  syncLpPicker(); buttons(); bindProductionActions();
}
function analysisListItems(items){
  if(!Array.isArray(items)) return []
  return items.map((item,index)=>{
    if(typeof item==='string') return {id:`rec-${index}`,title:item,body:''}
    return {
      ...item,
      id:item.id||`rec-${index}`,
      title:item.title||item.label||item.heading||'項目',
      body:item.body||item.detail||item.description||'',
    }
  })
}
function channelBreakdown(metrics){
  const grouped=new Map()
  filterMetricsByChannel(metrics).forEach(metric=>{
    const key=metric.source_medium||'(all)'
    if(!grouped.has(key)) grouped.set(key,{source_medium:key,sessions:0,conversions:0})
    const row=grouped.get(key)
    row.sessions+=Number(metric.sessions||0)
    row.conversions+=Number(metric.conversions||0)
  })
  return [...grouped.values()].sort((a,b)=>b.sessions-a.sessions)
}
function summarizeLogFunctions(rows){
  const grouped=new Map()
  rows.forEach(row=>{
    const key=row.function_name||'unknown'
    if(!grouped.has(key)) grouped.set(key,{function_name:key,total:0,error:0,warn:0,last_at:null})
    const item=grouped.get(key)
    item.total+=1
    if(row.level==='error') item.error+=1
    if(row.level==='warn') item.warn+=1
    if(!item.last_at||String(row.created_at)>String(item.last_at)) item.last_at=row.created_at
  })
  return [...grouped.values()].sort((a,b)=>b.total-a.total||String(b.last_at||'').localeCompare(String(a.last_at||'')))
}
function formatMetadataPreview(metadata){
  if(!metadata||!Object.keys(metadata).length) return ''
  const json=JSON.stringify(metadata)
  return json.length>220?`${json.slice(0,220)}…`:json
}
function previousAnalysisResults(){
  return (detailState.analysisResults||[]).slice(1)
}
function userMembershipProjectIds(accessUserId){
  return userSettingsState.memberships.filter(item=>item.access_user_id===accessUserId).map(item=>item.lp_project_id)
}
function selectedManagedUser(){
  const users=filteredManagedUsers()
  if(!users.length) return null
  let user=users.find(item=>item.id===uiState.selectedAccessUserId)
  if(!user){
    user=users[0]
    uiState.selectedAccessUserId=user.id
  }
  return user
}
function filteredManagedUsers(){
  const query=uiState.userSearchQuery.trim().toLowerCase()
  const users=userSettingsState.users||[]
  if(!query) return users
  return users.filter(user=>{
    const haystack=[user.email,user.full_name,user.profile?.full_name,userRoleLabel(user.role)].join(' ').toLowerCase()
    return haystack.includes(query)
  })
}
function renderUserProjectChecklist(selectedIds,disabled=false){
  if(!userSettingsState.projects.length){
    return '<div class="ga4-empty">選択可能なLPプロジェクトがありません。</div>'
  }
  const selectedSet=new Set(selectedIds||[])
  return `<div style="max-height:520px;overflow-y:auto;padding-right:6px;"><div class="ga4-check-grid">${userSettingsState.projects.map(project=>`<label style="display:grid;grid-template-columns:20px 1fr;gap:12px;align-items:start;padding:12px 14px;border:1px solid #dfe7f4;border-radius:10px;background:#fff;cursor:${disabled?'default':'pointer'};"><input type="checkbox" data-user-project value="${project.id}" ${selectedSet.has(project.id)?'checked':''} ${disabled?'disabled':''} style="width:18px;height:18px;margin:2px 0 0;"><span style="display:grid;gap:4px;"><b>${escapeHtml(project.name)}</b><small>${escapeHtml(project.clients?.name||'クライアント未設定')} / ${escapeHtml(project.folder_path)}</small><small>${escapeHtml(project.public_url||'URL未設定')}</small></span></label>`).join('')}</div></div>`
}
function syncUserProjectPanel(editor,role){
  if(!editor) return
  const projectPanel=editor.querySelector('[data-user-project-panel]')
  const adminNote=editor.querySelector('[data-user-project-admin-note]')
  const isAdmin=role==='admin'
  if(projectPanel) projectPanel.hidden=isAdmin
  if(adminNote) adminNote.hidden=!isAdmin
  editor.querySelectorAll('[data-user-project]').forEach(input=>{
    input.disabled=isAdmin
  })
}
function userRoleLabel(role){
  return role==='admin'?'管理者':'LP担当'
}
async function saveManagedUser(button){
  const auth=currentAuth()
  if(!auth.isAdmin||!auth.supabase) return
  const editor=button.closest('[data-user-editor]')
  if(!editor) return
  const accessUserId=editor.dataset.userId||''
  const emailInput=editor.querySelector('[data-user-email]')
  const nameInput=editor.querySelector('[data-user-name]')
  const roleInput=editor.querySelector('[data-user-role]')
  const activeInput=editor.querySelector('[data-user-active]')
  const email=String(emailInput?.value||'').trim().toLowerCase()
  const fullName=String(nameInput?.value||'').trim()
  const role=String(roleInput?.value||'lp_dashboard')
  const isActive=activeInput?Boolean(activeInput.checked):true
  const projectIds=[...editor.querySelectorAll('[data-user-project]:checked')].map(input=>input.value)
  if(!email){
    notice('メールアドレスを入力してください。')
    return
  }
  if(role==='lp_dashboard'&&!projectIds.length){
    notice('LP担当ユーザーには参加LPを1つ以上設定してください。')
    return
  }
  try{
    let savedId=accessUserId
    if(savedId){
      const {error}=await auth.supabase.from('access_users').update({email,full_name:fullName||null,role,is_active:isActive}).eq('id',savedId)
      if(error) throw error
    }else{
      const {data,error}=await auth.supabase.from('access_users').insert({email,full_name:fullName||null,role,is_active:isActive}).select('id').single()
      if(error) throw error
      savedId=data.id
    }
    const {error:deleteError}=await auth.supabase.from('access_user_lp_projects').delete().eq('access_user_id',savedId)
    if(deleteError) throw deleteError
    if(role==='lp_dashboard'&&projectIds.length){
      const rows=projectIds.map(lpProjectId=>({access_user_id:savedId,lp_project_id:lpProjectId}))
      const {error:insertError}=await auth.supabase.from('access_user_lp_projects').insert(rows)
      if(insertError) throw insertError
    }
    notice(savedId===accessUserId?'ユーザー設定を更新しました。':'ユーザーを追加しました。')
    await loadUserSettingsData(true)
    await loadDashboardData(true)
  }catch(error){
    console.error(error)
    notice(error?.message||'ユーザー設定の保存に失敗しました。')
  }
}
async function deleteManagedUser(button){
  const auth=currentAuth()
  if(!auth.isAdmin||!auth.supabase) return
  const editor=button.closest('[data-user-editor]')
  if(!editor?.dataset.userId) return
  try{
    const {error}=await auth.supabase.from('access_users').delete().eq('id',editor.dataset.userId)
    if(error) throw error
    notice('ユーザーを削除しました。')
    await loadUserSettingsData(true)
    await loadDashboardData(true)
  }catch(error){
    console.error(error)
    notice(error?.message||'ユーザー削除に失敗しました。')
  }
}
function filteredApiLogs(){
  return apiLogState.rows.filter(row=>{
    const levelMatch=uiState.apiLogLevel==='all'||row.level===uiState.apiLogLevel
    const query=uiState.apiLogQuery.trim().toLowerCase()
    if(!query) return levelMatch
    const haystack=[row.function_name,row.stage,row.message,row.client_name,row.lp_name,row.actor_email,JSON.stringify(row.metadata||{})].join(' ').toLowerCase()
    return levelMatch&&haystack.includes(query)
  })
}
function syncLpPicker(){
  const rows=currentDashboardRows()
  if(!rows.length){
    lpPicker.innerHTML=lps.map((lp,index)=>`<option value="${index}">${lp.name}</option>`).join('')
    lpPicker.value=String(lps.indexOf(selected))
    return
  }
  const choices=viewerRole==='client'?rows.filter(row=>row.client_id===(selectedClientId||rows[0].client_id)):rows
  const active=getSelectedDashboardRow()||choices[0]
  if(active) setSelectedFromRow(active)
  lpPicker.innerHTML=choices.map(row=>`<option value="${row.lp_project_id}">${escapeHtml(row.lp_name)}</option>`).join('')
  lpPicker.value=active?.lp_project_id||''
  const adminListLink=document.querySelector('[data-page="lps"]')
  if(adminListLink) adminListLink.style.display=viewerRole==='client'?'none':''
  const productionLink=document.querySelector('[data-page="production"]')
  if(productionLink) productionLink.style.display=viewerRole==='client'?'none':''
}
function enhancedDashboard(){
  const rows=currentDashboardRows()
  const publishRows=rows.map(row=>({row,publish:publishState(row)}))
  const liveCount=publishRows.filter(item=>item.publish.isLive).length
  const publicUrlCount=publishRows.filter(item=>item.publish.isUrlLive).length
  const configuredCount=rows.filter(row=>row.ga4_connection_status==='configured').length
  const syncedCount=rows.filter(row=>row.latest_sync_status==='succeeded').length
  const conversionAvg=rows.length?rows.reduce((sum,row)=>sum+Number(row.conversion_rate_30d||0),0)/rows.length:0
  const topRows=[...rows].sort((a,b)=>Number(b.conversions_30d||0)-Number(a.conversions_30d||0)).slice(0,5)
  const issueRows=rows.filter(row=>row.ga4_connection_status!=='configured'||row.latest_sync_status==='failed'||!publishState(row).isLive).slice(0,5)
  return `<div class="heading-row"><div><div class="eyebrow">OVERVIEW</div><h1>LP管理ダッシュボード</h1><p class="page-sub">公開中LP、GA4接続、同期状態、直近30日の成果を管理者がまとめて確認できます。</p></div><div class="ga4-actions"><button class="secondary" data-action="dashboard-refresh">更新</button><button class="primary" data-action="lp-add-copy">＋ LP追加</button></div></div>${dashboardState.error?`<div class="ga4-empty">${escapeHtml(dashboardState.error)}</div>`:''}<div class="stat-grid"><div class="panel stat"><small>管理LP数</small><strong>${formatCount(rows.length)} <small>件</small></strong><span>登録済みLP</span></div><div class="panel stat"><small>公開管理済み</small><strong>${formatCount(liveCount)} <small>件</small></strong><span>live flag が立っているLP</span></div><div class="panel stat"><small>運用URLあり</small><strong>${formatCount(publicUrlCount)} <small>件</small></strong><span>既存公開URLを持つLP</span></div><div class="panel stat"><small>平均CVR(30日)</small><strong>${conversionAvg.toFixed(2)} <small>%</small></strong><span>LP平均</span></div></div><div class="dashboard-grid"><section class="panel section-card"><h2>状態サマリ</h2><ul class="mini-list"><li><span>GA4同期成功</span><b>${formatCount(syncedCount)}件</b></li><li><span>GA4設定済み</span><b>${formatCount(configuredCount)}件</b></li><li><span>公開管理未接続</span><b>${formatCount(rows.filter(row=>publishState(row).isUrlLive&&!publishState(row).isLive).length)}件</b></li><li><span>最新分析あり</span><b>${formatCount(rows.filter(row=>row.latest_analysis_result_id).length)}件</b></li></ul></section><section class="panel section-card"><h2>成果上位LP（直近30日）</h2>${topRows.length?`<ul class="mini-list">${topRows.map(row=>`<li><span>${escapeHtml(row.client_name)} / ${escapeHtml(row.lp_name)}</span><b>CV ${formatCount(row.conversions_30d)} / CVR ${Number(row.conversion_rate_30d||0).toFixed(2)}%</b></li>`).join('')}</ul>`:`<div class="ga4-empty">表示できる GA4 データがまだありません。</div>`}</section><section class="panel section-card"><h2>優先確認LP</h2>${issueRows.length?`<ul class="mini-list">${issueRows.map(row=>`<li><span>${escapeHtml(row.client_name)} / ${escapeHtml(row.lp_name)}</span><b>${row.ga4_connection_status!=='configured'?'GA4設定確認':row.latest_sync_status==='failed'?'同期失敗':'公開管理接続'}</b></li>`).join('')}</ul>`:`<div class="ga4-empty">優先確認項目はありません。</div>`}</section></div><section class="panel table-panel"><div class="heading-row"><div><h2>LP運用状況</h2><p class="page-sub">直近30日集計、同期状況、公開状態をLP単位で確認します。</p></div></div>${dashboardState.loading&&!rows.length?`<div class="ga4-empty">ダッシュボードデータを読み込み中です。</div>`:''}${!rows.length&&!dashboardState.loading?`<div class="ga4-empty">対象データがありません。</div>`:`<table><thead><tr><th>クライアント / LP</th><th>公開状態</th><th>GA4</th><th>直近30日</th><th>最新同期 / 分析</th></tr></thead><tbody>${rows.map(row=>{const publish=publishState(row);return `<tr><td><button class="client-open client-name" data-action="detail" data-lp-id="${row.lp_project_id}">${escapeHtml(row.lp_name)}<span>${escapeHtml(row.client_name)} の詳細を開く →</span></button><div class="ga4-meta"><span>folder: <b>${escapeHtml(row.folder_path)}</b></span><span>URL: <b>${escapeHtml(row.public_url)}</b></span></div></td><td><div class="ga4-field-list">${statusBadge(publish.label,publish.tone)}<span>${escapeHtml(publish.detail)}</span><span>version <b>${escapeHtml(row.live_version_label||'未設定')}</b></span><span>commit <b>${escapeHtml(row.live_commit_sha||'未設定')}</b></span><span>公開日時 <b>${escapeHtml(formatDisplayDate(row.live_published_at))}</b></span></div></td><td><div class="ga4-field-list">${statusBadge(row.ga4_connection_status==='configured'?'設定済み':row.ga4_connection_status==='partial'?'一部不足':'未設定',dashboardTone(row.ga4_connection_status))}<span>property <b>${escapeHtml(row.ga4_property_id||'未設定')}</b></span><span>path <b>${escapeHtml(row.ga4_page_path||'未設定')}</b></span></div></td><td><div class="ga4-field-list"><span>sessions <b>${formatCount(row.sessions_30d)}</b></span><span>users <b>${formatCount(row.total_users_30d)}</b></span><span>pageViews <b>${formatCount(row.page_views_30d)}</b></span><span>CV <b>${formatCount(row.conversions_30d)}</b></span><span>CVR <b>${row.conversion_rate_30d===null?'--':`${Number(row.conversion_rate_30d).toFixed(2)}%`}</b></span></div></td><td><div class="ga4-field-list">${statusBadge(row.latest_sync_status||'未実行',dashboardTone(row.latest_sync_status||'failed'))}<span>最終取得 <b>${escapeHtml(formatDisplayDate(row.latest_sync_finished_at))}</b></span><span>最終分析 <b>${escapeHtml(formatDisplayDate(row.latest_analysis_created_at))}</b></span>${row.latest_sync_error_message?`<span>同期エラー <b>${escapeHtml(row.latest_sync_error_message)}</b></span>`:''}</div></td></tr>`}).join('')}</tbody></table>`}</section>`
}
function enhancedApiLogsAdmin(){
  const auth=currentAuth()
  if(!auth.isAdmin) return `<div class="ga4-empty">このページは管理者のみ表示できます。</div>`
  const rows=filteredApiLogs()
  const functionStats=summarizeLogFunctions(rows).slice(0,6)
  const errorCount=rows.filter(row=>row.level==='error').length
  const warnCount=rows.filter(row=>row.level==='warn').length
  const latest=rows[0]?.created_at||null
  return `<div class="ga4-check-grid"><div class="heading-row"><div><div class="eyebrow">API LOGS</div><h1>APIログ確認</h1><p class="page-sub">Edge Functions の受信、検証、ジョブ投入、失敗内容を時系列で確認できます。</p></div><button class="secondary" data-action="api-log-refresh">一覧を更新</button></div>${apiLogState.error?`<div class="ga4-empty">${escapeHtml(apiLogState.error)}</div>`:''}<div class="ga4-summary-grid"><section class="ga4-summary-card"><small>表示件数</small><strong>${rows.length}</strong><span>絞り込み後</span></section><section class="ga4-summary-card"><small>Error</small><strong>${errorCount}</strong><span>level=error</span></section><section class="ga4-summary-card"><small>Warn</small><strong>${warnCount}</strong><span>level=warn</span></section><section class="ga4-summary-card"><small>最新ログ</small><strong>${latest?formatDisplayDate(latest):'未取得'}</strong><span>created_at</span></section></div><div class="dashboard-grid"><section class="panel section-card"><h2>Function別サマリ</h2>${functionStats.length?`<ul class="mini-list">${functionStats.map(item=>`<li><span>${escapeHtml(item.function_name)}<br><small>latest ${escapeHtml(formatDisplayDate(item.last_at))}</small></span><b>${item.total}件 / E${item.error} W${item.warn}</b></li>`).join('')}</ul>`:`<div class="ga4-empty">サマリ対象のログがありません。</div>`}</section><section class="panel section-card"><h2>確認ポイント</h2><ul class="mini-list"><li><span>error が増えている function</span><b>再実行前に message を確認</b></li><li><span>status_code 4xx / 5xx</span><b>権限・入力値・secret を確認</b></li><li><span>duration_ms が長い処理</span><b>外部APIや再試行回数を確認</b></li></ul></section></div><section class="panel table-panel"><div class="heading-row"><div class="ga4-actions"><select data-action="api-log-level"><option value="all" ${uiState.apiLogLevel==='all'?'selected':''}>全レベル</option><option value="error" ${uiState.apiLogLevel==='error'?'selected':''}>error</option><option value="warn" ${uiState.apiLogLevel==='warn'?'selected':''}>warn</option><option value="info" ${uiState.apiLogLevel==='info'?'selected':''}>info</option></select><input type="search" data-action="api-log-query" value="${escapeHtml(uiState.apiLogQuery)}" placeholder="Function / LP / メッセージで検索"></div></div>${apiLogState.loading&&!rows.length?`<div class="ga4-empty">APIログを読み込み中です。</div>`:''}${!rows.length&&!apiLogState.loading?`<div class="ga4-empty">該当する API ログはありません。</div>`:`<table><thead><tr><th>時刻</th><th>Function / Stage</th><th>対象</th><th>内容</th><th>結果</th></tr></thead><tbody>${rows.map(row=>`<tr><td><div class="ga4-field-list"><span>${escapeHtml(formatDisplayDate(row.created_at))}</span><span>request <b>${escapeHtml(row.request_id)}</b></span></div></td><td><div class="ga4-field-list"><span>${statusBadge(row.level,row.level==='error'?'error':row.level==='warn'?'warn':'ok')}</span><span><b>${escapeHtml(row.function_name)}</b></span><span>${escapeHtml(row.stage)}</span></div></td><td><div class="ga4-field-list"><span>client <b>${escapeHtml(row.client_name||'--')}</b></span><span>lp <b>${escapeHtml(row.lp_name||'--')}</b></span><span>actor <b>${escapeHtml(row.actor_email||'--')}</b></span></div></td><td><div class="ga4-field-list"><span>${escapeHtml(row.message)}</span>${row.metadata&&Object.keys(row.metadata).length?`<span><b>${escapeHtml(formatMetadataPreview(row.metadata))}</b></span>`:''}</div></td><td><div class="ga4-field-list"><span>HTTP <b>${escapeHtml(row.http_method||'--')}</b></span><span>Status <b>${escapeHtml(row.status_code||'--')}</b></span><span>Duration <b>${escapeHtml(row.duration_ms||'--')}ms</b></span></div></td></tr>`).join('')}</tbody></table>`}</section></div>`
}
function userSettingsAdmin(){
  const auth=currentAuth()
  if(!auth.isAdmin) return `<div class="ga4-empty">このページは管理者のみ表示できます。</div>`
  const users=userSettingsState.users
  const filteredUsers=filteredManagedUsers()
  const selectedUser=selectedManagedUser()
  const activeUsers=users.filter(user=>user.is_active)
  const admins=users.filter(user=>user.role==='admin')
  return `<div class="ga4-check-grid"><div class="heading-row"><div><div class="eyebrow">USER ACCESS</div><h1>ユーザー設定</h1><p class="page-sub">Googleログイン後に利用できるユーザーと、参加できるLPプロジェクトを管理します。</p></div><button class="secondary" data-action="user-settings-refresh">一覧を更新</button></div>${userSettingsState.error?`<div class="ga4-empty">${escapeHtml(userSettingsState.error)}</div>`:''}<div class="ga4-summary-grid"><section class="ga4-summary-card"><small>登録ユーザー</small><strong>${users.length}</strong><span>設定レコード数</span></section><section class="ga4-summary-card"><small>有効ユーザー</small><strong>${activeUsers.length}</strong><span>is_active=true</span></section><section class="ga4-summary-card"><small>管理者</small><strong>${admins.length}</strong><span>全LPにアクセス可</span></section><section class="ga4-summary-card"><small>LPプロジェクト</small><strong>${userSettingsState.projects.length}</strong><span>割り当て候補</span></section></div><section class="panel section-card"><h2>新規ユーザー追加</h2><div data-user-editor class="ga4-check-grid"><div class="dashboard-grid" style="grid-template-columns:minmax(280px,360px) minmax(0,1fr);"><section class="panel section-card"><div class="ga4-field-list"><label>メールアドレス<input type="email" data-user-email placeholder="user@example.com"></label><label>表示名<input type="text" data-user-name placeholder="表示名"></label><label>権限<select data-user-role data-user-role-mode="new"><option value="lp_dashboard" ${uiState.newUserRole==='lp_dashboard'?'selected':''}>LP担当</option><option value="admin" ${uiState.newUserRole==='admin'?'selected':''}>管理者</option></select></label><label style="display:flex;align-items:center;gap:10px;"><input type="checkbox" data-user-active checked style="width:18px;height:18px;margin:0;"> 有効</label></div></section><section class="panel section-card" data-user-project-panel ${uiState.newUserRole==='admin'?'hidden':''}><h2>参加LPプロジェクト</h2>${renderUserProjectChecklist([],false)}</section><section class="panel section-card" data-user-project-admin-note ${uiState.newUserRole==='admin'?'':'hidden'}><div class="ga4-empty">管理者は全LPプロジェクトを閲覧できます。追加選択は不要です。</div></section></div><div class="ga4-actions"><button class="primary" data-action="user-save">追加する</button></div></div></section><section class="panel table-panel"><div class="heading-row"><div><h2>登録済みユーザー</h2><p class="page-sub">行を選択すると下で詳細を編集できます。保護ユーザーは削除できません。</p></div><div class="ga4-actions"><input type="search" data-action="user-search" value="${escapeHtml(uiState.userSearchQuery)}" placeholder="メールアドレス / 表示名で検索"></div></div>${userSettingsState.loading&&!users.length?`<div class="ga4-empty">ユーザー設定を読み込み中です。</div>`:''}${!filteredUsers.length&&!userSettingsState.loading?`<div class="ga4-empty">該当するユーザーがありません。</div>`:`<table><thead><tr><th>メールアドレス</th><th>表示名</th><th>権限</th><th>状態</th><th>参加LP</th><th>ログイン</th></tr></thead><tbody>${filteredUsers.map(user=>{const selected=user.id===selectedUser?.id;const membershipCount=user.role==='admin'?'ALL':userMembershipProjectIds(user.id).length;return `<tr data-action="user-select" data-user-id="${user.id}" style="cursor:pointer;${selected?'background:#eef4ff;':''}"><td><b>${escapeHtml(user.email)}</b>${user.is_protected?`<div>${statusBadge('保護','warn')}</div>`:''}</td><td>${escapeHtml(user.full_name||user.profile?.full_name||'--')}</td><td>${escapeHtml(userRoleLabel(user.role))}</td><td>${user.is_active?statusBadge('有効','ok'):statusBadge('無効','error')}</td><td>${membershipCount}</td><td>${user.profile?.id?'済':'未'}</td></tr>`}).join('')}</tbody></table>`}</section>${selectedUser?`<section class="panel section-card" data-user-editor data-user-id="${selectedUser.id}"><div class="heading-row"><div><h2>${escapeHtml(selectedUser.email)}</h2><p class="page-sub">${selectedUser.profile?.id?'Googleログイン済み':'未ログイン'} / ${escapeHtml(userRoleLabel(selectedUser.role))}</p></div><div class="ga4-actions">${selectedUser.is_protected?statusBadge('保護ユーザー','warn'):''}${selectedUser.is_active?statusBadge('有効','ok'):statusBadge('無効','error')}</div></div><div class="dashboard-grid" style="grid-template-columns:minmax(280px,360px) minmax(0,1fr);"><section class="panel section-card"><div class="ga4-field-list"><label>メールアドレス<input type="email" data-user-email value="${escapeHtml(selectedUser.email)}" ${selectedUser.is_protected?'disabled':''}></label><label>表示名<input type="text" data-user-name value="${escapeHtml(selectedUser.full_name||selectedUser.profile?.full_name||'')}"></label><label>権限<select data-user-role data-user-role-mode="existing" ${selectedUser.is_protected?'disabled':''}><option value="lp_dashboard" ${selectedUser.role==='lp_dashboard'?'selected':''}>LP担当</option><option value="admin" ${selectedUser.role==='admin'?'selected':''}>管理者</option></select></label><label style="display:flex;align-items:center;gap:10px;"><input type="checkbox" data-user-active ${selectedUser.is_active?'checked':''} ${selectedUser.is_protected?'disabled':''} style="width:18px;height:18px;margin:0;"> 有効</label></div></section><section class="panel section-card" data-user-project-panel ${selectedUser.role==='admin'?'hidden':''}><h2>参加LPプロジェクト</h2>${renderUserProjectChecklist(userMembershipProjectIds(selectedUser.id),false)}</section><section class="panel section-card" data-user-project-admin-note ${selectedUser.role==='admin'?'':'hidden'}><div class="ga4-empty">管理者は全LPプロジェクトを閲覧できます。選択は不要です。</div></section></div><div class="ga4-actions"><button class="secondary" data-action="user-save">保存</button><button class="secondary" data-action="user-delete" ${selectedUser.is_protected?'disabled':''}>削除</button></div></section>`:''}</div>`
}
function enhancedList(){
  const rows=currentDashboardRows()
  const clientMap=new Map()
  rows.forEach(row=>{if(!clientMap.has(row.client_id)) clientMap.set(row.client_id,{id:row.client_id,name:row.client_name,rows:[]});clientMap.get(row.client_id).rows.push(row)})
  const clients=[...clientMap.values()].map(client=>{
    const scores=client.rows.map(computeHealthScore)
    const latest=[...client.rows].sort((a,b)=>String(b.latest_sync_finished_at||b.live_published_at||'').localeCompare(String(a.latest_sync_finished_at||a.live_published_at||'')))[0]
    return {id:client.id,name:client.name,lpCount:client.rows.length,average:scores.length?Math.round(scores.reduce((sum,value)=>sum+value,0)/scores.length):0,live:client.rows.filter(row=>row.publish_status==='live').length,configured:client.rows.filter(row=>row.ga4_connection_status==='configured').length,update:latest?.latest_sync_finished_at||latest?.live_published_at||latest?.latest_analysis_created_at||null}
  }).sort((a,b)=>a.name.localeCompare(b.name,'ja'))
  return `<div class="heading-row"><div><div class="eyebrow">ADMIN / CLIENT MANAGEMENT</div><h1>クライアント一覧</h1><p class="page-sub">クライアントごとの LP 運用状況を確認し、個別画面を開きます。</p></div><button class="primary" data-action="client-add">＋ クライアント追加</button></div>${dashboardState.error?`<div class="ga4-empty">${escapeHtml(dashboardState.error)}</div>`:''}<div class="toolbar"><button class="filter-btn active">すべて ${clients.length}</button><button class="filter-btn">要確認 ${clients.filter(client=>client.live===0).length}</button><button class="filter-btn">稼働中 ${clients.filter(client=>client.live>0).length}</button></div><section class="panel table-panel">${dashboardState.loading&&!clients.length?`<div class="ga4-empty">クライアント一覧を読み込み中です。</div>`:''}${!clients.length&&!dashboardState.loading?`<div class="ga4-empty">対象クライアントがありません。</div>`:`<table><thead><tr><th>クライアント名</th><th>運用LP数</th><th>平均健全度</th><th>公開中LP</th><th>GA4設定済み</th><th>最終更新</th><th></th></tr></thead><tbody>${clients.map(client=>`<tr class="row-link"><td><button class="client-open client-name" data-action="open-client" data-client-id="${client.id}">${escapeHtml(client.name)}<span>個別クライアント画面を開く →</span></button></td><td><b>${client.lpCount} 件</b></td><td><span class="score ${scoreClass(client.average)}">${client.average}</span></td><td>${client.live} 件</td><td>${client.configured} 件</td><td>${escapeHtml(formatDisplayDate(client.update))}</td><td>›</td></tr>`).join('')}</tbody></table>`}<div class="pagination"><span>${clients.length} クライアントを表示</span></div></section>`
}
function lpMeasurementIssues(row,setting){
  const issues=[]
  if(!/^\d+$/.test(String(setting?.ga4_property_id||row.ga4_property_id||'')))issues.push('GA4プロパティ未設定')
  if(!/^G-[A-Z0-9]+$/.test(String(setting?.ga4_measurement_id||'')))issues.push('GA4測定ID未設定')
  const path=setting?.ga4_page_path||row.ga4_page_path||''
  let expected=''
  try{expected=new URL(row.public_url).pathname}catch{}
  if(!path)issues.push('計測ページパス未設定')
  else if(expected&&path!==expected)issues.push('計測ページパスが公開URLと不一致')
  if(setting?.is_active===false)issues.push('GA4同期が無効')
  if(row.latest_sync_status==='failed')issues.push('GA4同期失敗')
  if(!/^GTM-[A-Z0-9]+$/.test(String(setting?.gtm_container_id||'')))issues.push('GTMコンテナ未設定')
  return issues
}
function clientMeasurementPanel(rows){
  if(!dashboardState.analyticsSettingsLoaded)return `<section class="panel section-card"><h2>GA4・GTMの設定確認</h2><p>${escapeHtml(dashboardState.error||'設定状況を確認しています。')}</p><button class="secondary" data-action="dashboard-refresh">再確認</button></section>`
  const pending=rows.map(row=>({row,issues:lpMeasurementIssues(row,dashboardState.analyticsSettings.find(s=>s.lp_project_id===row.lp_project_id))})).filter(item=>item.issues.length)
  return `<section class="panel section-card"><div class="heading-row"><div><h2>GA4・GTMの設定が必要なLP</h2><p class="page-sub">${pending.length}件。未設定・無効・同期失敗を確認できます。IDの登録だけでは、タグの公開・設置・イベント受信の確認は完了しません。</p></div><button class="secondary" data-action="dashboard-refresh">設定状況を更新</button></div>${pending.length?pending.map(({row,issues})=>`<div class="alert-row"><div><h3>${escapeHtml(row.lp_name)}</h3><p>${escapeHtml(row.folder_path)}</p><p>${issues.map(issue=>escapeHtml(issue)).join(' / ')}</p>${row.latest_sync_status==='failed'&&row.latest_sync_error_message?`<p>${escapeHtml(row.latest_sync_error_message)}</p>`:''}</div>${currentAuth().isAdmin?`<button class="primary" data-action="client-setup" data-lp-id="${escapeHtml(row.lp_project_id)}">GA4・GTMを設定する</button>`:'<span>管理者に設定を依頼してください。</span>'}</div>`).join(''):'<p>登録設定の不足・同期失敗はありません。実際の計測はLPとGA4で確認してください。</p>'}</section>`
}
function enhancedClientHome(){
  const rows=getSelectedClientRows()
  const row=getSelectedDashboardRow()
  const clientName=row?.client_name||selected.client
  const totals=rows.reduce((sum,item)=>{sum.sessions+=Number(item.sessions_30d||0);sum.conversions+=Number(item.conversions_30d||0);return sum},{sessions:0,conversions:0})
  return `<div class="client-page-label">個別クライアント画面 / ${escapeHtml(clientName)}</div><div class="heading-row"><div><div class="eyebrow">CLIENT OVERVIEW</div><h1>${escapeHtml(clientName)}</h1><p class="page-sub">集客LPの状態、GA4の同期、分析結果をクライアント単位で確認します。</p></div><div class="ga4-actions"><button class="secondary" onclick="go('lps')">管理者画面に戻る</button><button class="secondary" data-action="lp-add-template">テンプレートからLP追加</button><button class="primary" data-action="lp-add-copy">既存LPをコピーして追加</button></div></div><div class="stat-grid"><div class="panel stat"><small>対象LP</small><strong>${formatCount(rows.length)}</strong><span>クライアント配下</span></div><div class="panel stat"><small>公開管理済み</small><strong>${formatCount(rows.filter(item=>publishState(item).isLive).length)}</strong><span>live version あり</span></div><div class="panel stat"><small>直近30日CV</small><strong>${formatCount(totals.conversions)}</strong><span>全LP合計</span></div><div class="panel stat"><small>直近30日Session</small><strong>${formatCount(totals.sessions)}</strong><span>全LP合計</span></div></div>${clientMeasurementPanel(rows)}<section class="panel section-card"><h2>LP一覧</h2>${rows.length?`<div class="client-lp-grid">${rows.map(item=>`<button class="client-lp-card" data-action="detail" data-lp-id="${item.lp_project_id}"><span class="score ${scoreClass(computeHealthScore(item))}">${computeHealthScore(item)}</span><b>${escapeHtml(item.lp_name)}</b><small class="lp-description">${escapeHtml(lpDescription(item))}</small><small>フェーズ：${escapeHtml(phaseLabel(item))} / ${escapeHtml(publishState(item).label)} / CVR ${item.conversion_rate_30d===null?'--':`${Number(item.conversion_rate_30d).toFixed(2)}%`}</small><span>LP詳細を開く →</span></button>`).join('')}</div>`:`<div class="ga4-empty">対象 LP がありません。</div>`}</section>`
}
function enhancedLpVariants(){
  const rows=getSelectedClientRows()
  const row=getSelectedDashboardRow()
  const clientName=row?.client_name||selected.client
  const creationJob=latestLpCreationJob()
  const creationStatus=lpCreationStatusSummary(creationJob)
  const creating=hasActiveLpCreationJob()
  const creationPanel=creationJob?`<section class="panel section-card"><div class="version-history-heading"><div><span>LP CREATE STATUS</span><h2>LP作成ステータス</h2></div><small>${creating?'自動更新中':'最終更新 '+escapeHtml(formatDisplayDate(creationJob.updated_at||creationJob.finished_at||creationJob.created_at))}</small></div><div class="ga4-field-list"><span>状態 <b>${statusBadge(creationStatus.label,creationStatus.tone)}</b></span><span>詳細 <b>${activeDetailText(creationStatus.detail,creating)}</b></span><span>job <b>${escapeHtml(creationJob.id.slice(0,8))}</b></span><span>作成 <b>${escapeHtml(formatDisplayDate(creationJob.created_at))}</b></span></div>${creationJob.status==='failed'?`<div class="ga4-empty">失敗理由：${escapeHtml(creationJob.error_message||'不明')}</div>`:''}${jobProgressHtml(creationJob)}</section>`:''
  return `<div class="client-page-label">個別クライアント画面 / ${escapeHtml(clientName)}</div><div class="heading-row"><div><div class="eyebrow">LP VARIATIONS</div><h1>LP一覧</h1><p class="page-sub">クライアント配下のLPを一覧し、公開状態と直近30日成果を確認します。mainLPは既存URLを維持し、追加LPは client/lp2 形式で作成します。</p></div><div class="ga4-actions"><button class="secondary" data-action="client-setup">GA4・GTM自動設定</button><span class="tag">${rows.length} LP</span><button class="secondary" data-action="lp-add-template" ${creating?'disabled':''}>${creating?'LP作成中':'テンプレートからLP追加'}</button><button class="primary" data-action="lp-add-copy" ${creating?'disabled':''}>${creating?'LP作成中':'既存LPをコピーして追加'}</button></div></div>${creationPanel}<section class="panel table-panel">${rows.length?`<table><thead><tr><th>LP名 / 内容</th><th>公開状態</th><th>Sessions</th><th>CV</th><th>CVR</th><th>最終同期</th><th></th></tr></thead><tbody>${rows.map(item=>{const publish=publishState(item);const isPrimary=item.is_primary===true||Number(item.lp_number||0)===1||String(item.folder_path||'').endsWith('/lp1');return `<tr><td><div class="lp-name">${escapeHtml(item.lp_name)}</div><div class="lp-description">${escapeHtml(lpDescription(item))}</div><div class="client">${escapeHtml(item.folder_path)}</div></td><td><div class="ga4-field-list compact">${statusBadge(publish.label,publish.tone)}<span>${escapeHtml(publish.detail)}</span></div></td><td>${formatCount(item.sessions_30d)}</td><td>${formatCount(item.conversions_30d)}</td><td>${item.conversion_rate_30d===null?'--':`${Number(item.conversion_rate_30d).toFixed(2)}%`}</td><td>${escapeHtml(formatDisplayDate(item.latest_sync_finished_at))}</td><td><div class="ga4-actions stack"><button class="secondary" data-action="detail" data-lp-id="${item.lp_project_id}">詳細</button>${isPrimary?'':`<button class="secondary danger" data-action="lp-archive" data-lp-id="${item.lp_project_id}">削除</button>`}</div></td></tr>`}).join('')}</tbody></table>`:`<div class="ga4-empty">対象 LP がありません。</div>`}</section>`
}
function enhancedDetailContext(active){
  const row=detailState.overview||getSelectedDashboardRow()
  const latestVersion=currentVersions()[0]
  const analysis=latestAnalysisResult()
  const score=computeHealthScore(row)
  const publish=publishState(row)
  return `<div class="back" onclick="go('lp-variants')">‹ LP一覧に戻る</div><section class="panel detail-hero"><div class="detail-heading"><div><div class="eyebrow">LP DETAIL / ${escapeHtml(row?.folder_path||'LP')}</div><h1>${escapeHtml(row?.lp_name||selected.name)}</h1><p class="page-sub">${escapeHtml(row?.client_name||selected.client)} ｜ 公開URL： <b>${escapeHtml(row?.public_url||'未設定')}</b></p></div><div><button class="secondary" data-action="rollback" disabled title="復元対象の選択・確認手順は未実装です">↶ ロールバック（デモ）</button> <button class="primary" data-action="publish">本番反映へ</button></div></div><div class="detail-meta"><div>ヘルススコア<b><span class="score ${scoreClass(score)}">${score}</span></b></div><div>公開状態<b>${statusBadge(publish.label,publish.tone)}</b></div><div>最新バージョン<b>${escapeHtml(latestVersion?.version_label||row?.live_version_label||'未設定')}</b></div><div>次のアクション<b>${analysis?'改善点を確認':'GA,分析を実行'}</b></div></div></section><div class="tabs"><button class="${active==='detail'?'active':''}" onclick="go('detail')">サマリー</button><button class="${active==='analysis'?'active':''}" onclick="go('analysis')">GA,分析</button><button class="${active==='proposals'?'active':''}" onclick="go('proposals')">改善点の洗い出し</button><button class="${active==='execution'?'active':''}" onclick="go('execution')">修正実行</button><button class="${active==='versions'?'active':''}" onclick="go('versions')">改善履歴・バージョン</button></div>`
}
function enhancedDetail(){
  const row=detailState.overview||getSelectedDashboardRow()
  const analysis=latestAnalysisResult()
  const publish=publishState(row)
  return enhancedDetailContext('detail')+`${detailState.error?`<div class="ga4-empty">${escapeHtml(detailState.error)}</div>`:''}<div class="detail-grid"><section class="panel preview"><div class="phone"><small>${escapeHtml(row?.client_slug||'AILP')}</small><h3>${escapeHtml(analysis?.summary||row?.latest_analysis_summary||row?.lp_name||'LP詳細')}</h3><p>公開URLはそのままに、成果と分析を見ながら改善履歴を管理します。</p><div class="line-btn">公開URLを確認</div></div></section><section class="panel detail-info"><h2>現状サマリ</h2><div class="ga4-field-list"><span>公開状態 <b>${escapeHtml(publish.label)}</b></span><span>公開管理 <b>${escapeHtml(publish.detail)}</b></span><span>GA4 <b>${escapeHtml(row?.ga4_connection_status||'missing')}</b></span><span>直近30日 Session <b>${formatCount(row?.sessions_30d)}</b></span><span>直近30日 CV <b>${formatCount(row?.conversions_30d)}</b></span><span>直近30日 CVR <b>${row?.conversion_rate_30d===null?'--':`${Number(row?.conversion_rate_30d).toFixed(2)}%`}</b></span><span>最終同期 <b>${escapeHtml(formatDisplayDate(row?.latest_sync_finished_at))}</b></span></div><hr><h2>AIによる最新要約</h2><p>${escapeHtml(analysis?.summary||row?.latest_analysis_summary||'まだ分析結果がありません。分析実行から開始してください。')}</p><div class="actions"><button class="secondary" data-action="analyze-run">分析を更新</button><button class="primary" onclick="go('proposals')">改善提案を見る</button></div></section></div>`
}
function enhancedAnalysis(){
  const row=detailState.overview||getSelectedDashboardRow()
  const metrics=metricsForActivePeriod()
  const daily=aggregateMetrics(metrics)
  const totals=analysisTotals()
  const cvr=totals.sessions?((totals.conversions/totals.sessions)*100):0
  const channels=channelBreakdown(metrics).slice(0,5)
  const latestMetric=daily[daily.length-1]
  return enhancedDetailContext('analysis')+`${detailState.error?`<div class="ga4-empty">${escapeHtml(detailState.error)}</div>`:''}<div class="heading-row"><div><div class="eyebrow">PERFORMANCE</div><h1>LP分析</h1><p class="page-sub">${escapeHtml(row?.client_name||selected.client)} / ${escapeHtml(row?.lp_name||selected.name)}</p></div><button class="secondary">期間：${analysisPeriod} ▾</button></div><div class="stat-grid"><div class="panel stat"><small>セッション</small><strong>${formatCount(totals.sessions)}</strong><span>${analysisPeriod}</span></div><div class="panel stat"><small>CV数</small><strong>${formatCount(totals.conversions)}</strong><span>${analysisPeriod}</span></div><div class="panel stat"><small>CVR</small><strong>${cvr.toFixed(2)}%</strong><span>${analysisPeriod}</span></div><div class="panel stat"><small>PV</small><strong>${formatCount(totals.screen_page_views)}</strong><span>${analysisPeriod}</span></div></div><div class="dashboard-grid"><section class="panel section-card"><h2>指標サマリ</h2><ul class="mini-list"><li><span>最新計測日</span><b>${escapeHtml(latestMetric?.metric_date||row?.last_metric_date||'未取得')}</b></li><li><span>計測ユーザー</span><b>${formatCount(totals.total_users)}</b></li><li><span>イベント数</span><b>${formatCount(totals.event_count)}</b></li><li><span>平均エンゲージメント</span><b>${row?.avg_engagement_rate_30d===null||row?.avg_engagement_rate_30d===undefined?'--':`${(Number(row.avg_engagement_rate_30d)*100).toFixed(1)}%`}</b></li></ul></section><section class="panel section-card"><h2>CV推移</h2><div class="chart">${renderMiniTrendSvg(daily.map(item=>item.conversions))}</div></section><section class="panel section-card"><h2>流入チャネル</h2>${channels.length?`<ul class="mini-list">${channels.map(channel=>`<li><span>${escapeHtml(channel.source_medium)}</span><b>${formatCount(channel.sessions)} / CV ${formatCount(channel.conversions)}</b></li>`).join('')}</ul>`:`<div class="ga4-empty">チャネル別データがありません。</div>`}</section><section class="panel section-card"><h2>AIインサイト</h2><p>${escapeHtml(latestAnalysisResult()?.summary||'AI分析結果がまだありません。')}</p><button class="primary" data-action="analyze-run">分析を更新</button></section></div>`
}
function enhancedProposals(){
  const analysis=latestAnalysisResult()
  const findings=analysisListItems(analysis?.findings)
  const recommendations=analysisListItems(analysis?.recommendations)
  const previous=previousAnalysisResults()
  return enhancedDetailContext('proposals')+`${detailState.error?`<div class="ga4-empty">${escapeHtml(detailState.error)}</div>`:''}<div class="heading-row"><div><div class="eyebrow">AI OPTIMIZATION</div><h1>改善提案</h1><p class="page-sub">最新のGA4実績と保存済み分析結果を表示します。</p></div><button class="secondary" data-action="analyze-run">分析を再実行</button></div>${!analysis?`<div class="panel ga4-empty">まだ分析結果がありません。まず「分析を再実行」を押してください。</div>`:`<div class="dashboard-grid"><section class="panel section-card"><h2>最新サマリ</h2><p>${escapeHtml(analysis.summary)}</p><ul class="mini-list"><li><span>スコア</span><b>${analysis.score??'--'}</b></li><li><span>作成日時</span><b>${escapeHtml(formatDisplayDate(analysis.created_at))}</b></li><li><span>モデル</span><b>${escapeHtml(analysis.model||'heuristic')}</b></li></ul></section><section class="panel section-card"><h2>主要な気づき</h2>${findings.length?`<ul class="mini-list">${findings.map(item=>`<li><span>${escapeHtml(item.title)}</span><b>${escapeHtml(item.body||'')}</b></li>`).join('')}</ul>`:`<div class="ga4-empty">気づきがありません。</div>`}</section><section class="panel section-card"><h2>推奨アクション</h2>${recommendations.length?`<ul class="mini-list">${recommendations.map(item=>`<li><span>${escapeHtml(item.title)}</span><b>${escapeHtml(item.body||'')}</b></li>`).join('')}</ul>`:`<div class="ga4-empty">推奨アクションがありません。</div>`}</section>${previous.length?`<section class="panel section-card"><h2>過去の分析履歴</h2><ul class="mini-list">${previous.slice(0,5).map(item=>`<li><span>${escapeHtml(formatDisplayDate(item.created_at))}<br><small>${escapeHtml(item.model||'heuristic')}</small></span><b>score ${item.score??'--'}</b></li>`).join('')}</ul></section>`:''}</div>`}`
}
function enhancedVersions(){
  const row=detailState.overview||getSelectedDashboardRow()
  const versions=currentVersions()
  return enhancedDetailContext('versions')+`${detailState.error?`<div class="ga4-empty">${escapeHtml(detailState.error)}</div>`:''}<div class="heading-row"><div><div class="eyebrow">VERSION CONTROL</div><h1>バージョン管理</h1><p class="page-sub">${escapeHtml(row?.lp_name||selected.name)}</p></div><button class="primary" data-action="new">＋ 新バージョンを作成</button></div>${!versions.length?`<div class="panel ga4-empty">バージョン情報がまだありません。</div>`:`<section class="panel table-panel"><table><thead><tr><th>バージョン</th><th>ステータス</th><th>ブランチ / Commit</th><th>変更内容</th><th>作成 / 公開</th></tr></thead><tbody>${versions.map(version=>{const status=versionStatus(version);return `<tr><td><div class="lp-name">${escapeHtml(version.version_label||version.commit_sha?.slice(0,7)||'未設定')}</div><div class="client">${escapeHtml(version.folder_path||row?.folder_path||'')}</div></td><td><div class="ga4-field-list">${statusBadge(status.label,status.tone)}${version.is_production?`<span>current live</span>`:''}${version.replaced_at?`<span>置換 ${escapeHtml(formatDisplayDate(version.replaced_at))}</span>`:''}</div></td><td><div class="ga4-field-list"><span>branch <b>${escapeHtml(version.branch||'--')}</b></span><span>commit <b>${escapeHtml(version.commit_sha||'--')}</b></span></div></td><td>${escapeHtml(version.change_summary||'変更概要未設定')}</td><td><div class="ga4-field-list"><span>作成 <b>${escapeHtml(formatDisplayDate(version.created_at))}</b></span><span>公開 <b>${escapeHtml(formatDisplayDate(version.published_at))}</b></span></div></td></tr>`}).join('')}</tbody></table></section>`}`
}
function enhancedHistory(){
  const versions=currentVersions().filter(version=>version.is_production||version.published_at)
  const deployments=detailState.deployments||[]
  const timeline=[...versions.map(version=>({date:version.published_at||version.created_at,title:`${version.version_label||version.commit_sha?.slice(0,7)||'version'} を登録`,body:version.change_summary||'変更概要未設定'})),...deployments.map(deploy=>({date:deploy.deployed_at||deploy.created_at,title:`${deploy.status||'deploy'} / ${deploy.commit_sha?.slice(0,7)||'--'}`,body:deploy.public_url||deploy.deploy_url||'URL未設定'}))].sort((a,b)=>String(b.date).localeCompare(String(a.date)))
  return enhancedDetailContext('history')+`<div class="heading-row"><div><div class="eyebrow">PUBLISH HISTORY</div><h1>公開履歴</h1><p class="page-sub">${escapeHtml((detailState.overview||getSelectedDashboardRow())?.lp_name||selected.name)} の公開・デプロイ履歴</p></div><button class="primary" data-action="publish">修正実行で本番反映</button></div>${timeline.length?`<section class="panel section-card"><ul class="mini-list">${timeline.map(item=>`<li><span><b>${escapeHtml(item.title)}</b><br>${escapeHtml(item.body)}</span><b>${escapeHtml(formatDisplayDate(item.date))}</b></li>`).join('')}</ul></section>`:`<div class="panel ga4-empty">公開履歴がまだありません。</div>`}`
}
function lpPreviewUrl(row){
  const url=String(row?.public_url||'')
  if(url.includes('dec-site.site')) return `https://dec-site.netlify.app/${String(row?.folder_path||'').replace(/^\/+|\/+$/g,'')}/`
  return url||'about:blank'
}
function proposalPriorityLabel(item,index){
  if(item.priority==='high'||item.priority===1||index===0) return '最優先'
  if(item.priority==='medium'||item.priority===2) return '優先'
  if(item.priority==='low'||item.priority===3) return '次点'
  return item.priority||`改善 ${String(index+1).padStart(2,'0')}`
}
function proposalTone(item,index){
  if(item.priority==='high'||item.priority===1||index===0) return 'high'
  if(item.priority==='medium'||item.priority===2) return 'medium'
  return 'low'
}
function proposalRoute(item){
  const route=String(item.route||'').toLowerCase()
  const area=String(item.target_area||'').toLowerCase()
  if(route==='micro'||['cta','faq','measurement'].includes(area)) return 'micro'
  if(route==='measurement') return 'micro'
  return 'macro'
}
function proposalImpact(item){
  return item.expected_effect||item.impact||item.target_area||'改善仮説'
}
function proposalEvidenceText(item){
  const parts=[]
  if(Array.isArray(item.ga4_evidence)) parts.push(...item.ga4_evidence)
  if(Array.isArray(item.evidence)) parts.push(...item.evidence)
  if(item.reason_chain) parts.push(item.reason_chain)
  return parts.filter(Boolean).join('\n')||item.body||''
}
function proposalHypothesisText(item){
  return item.hypothesis||item.expected_effect||item.body||item.review_note||''
}
function currentAiProposalItems(){
  const analysis=latestAnalysisResult()
  return analysisListItems(analysis?.recommendations).map((item,index)=>{
    const id=String(item.id||`rec-${index}`)
    const saved=proposalDraftEdits[id]||{}
    return {
      ...item,
      id,
      title:saved.title??item.title,
      evidence:saved.evidence??proposalEvidenceText(item),
      hypothesis:saved.hypothesis??proposalHypothesisText(item),
      priorityLabel:proposalPriorityLabel(item,index),
      route:proposalRoute(item),
      tone:proposalTone(item,index),
      impact:saved.impact??proposalImpact(item),
    }
  })
}
function saveProposalDraft(id){
  const card=document.querySelector(`[data-proposal-id="${id}"]`)
  if(!card) return
  proposalDraftEdits[id]={
    title:card.querySelector('[data-proposal-field="title"]')?.value.trim()||'',
    evidence:card.querySelector('[data-proposal-field="evidence"]')?.value.trim()||'',
    hypothesis:card.querySelector('[data-proposal-field="hypothesis"]')?.value.trim()||'',
  }
  notice('改善案を保存しました。draft生成時にこの内容を使います。')
}
function saveAllProposalDrafts(){
  currentAiProposalItems().forEach(item=>{
    const card=document.querySelector(`[data-proposal-id="${item.id}"]`)
    if(!card) return
    proposalDraftEdits[item.id]={
      title:card.querySelector('[data-proposal-field="title"]')?.value.trim()||item.title,
      evidence:card.querySelector('[data-proposal-field="evidence"]')?.value.trim()||item.evidence,
      hypothesis:card.querySelector('[data-proposal-field="hypothesis"]')?.value.trim()||item.hypothesis,
    }
  })
}
function proposalDraftRecommendations(route='all'){
  return currentAiProposalItems()
    .filter(item=>route==='all'||item.route===route)
    .map(item=>({
      title:item.title,
      body:item.hypothesis||item.body,
      evidence:item.evidence?[item.evidence]:item.evidence,
      priority:item.priority==='high'||item.priorityLabel==='最優先'?'high':item.priority==='medium'||item.priorityLabel==='優先'?'medium':'low',
      route:item.route,
      target_area:item.target_area||item.area||(item.route==='micro'?'cta':'hero'),
      target_selector_or_text:item.target_selector_or_text||item.selector||'',
      expected_effect:item.expected_effect||item.impact||item.hypothesis,
      ga4_evidence:item.ga4_evidence||[],
      html_evidence:item.html_evidence||[],
      reason_chain:item.reason_chain||item.evidence||'',
      validation_metric:item.validation_metric||'',
      implementation_scope:item.implementation_scope||'medium',
      approved_for_draft:true,
      review_note:item.review_note||'管理画面で確認・編集したAI提案をdraft生成に使用',
    }))
}
function draftVersionStamp(prefix='ui'){
  const now=new Date()
  return `${prefix}-${now.getFullYear()}${String(now.getMonth()+1).padStart(2,'0')}${String(now.getDate()).padStart(2,'0')}-${String(now.getHours()).padStart(2,'0')}${String(now.getMinutes()).padStart(2,'0')}${String(now.getSeconds()).padStart(2,'0')}`
}
async function startDraftFromSavedProposals(route='macro'){
  saveAllProposalDrafts()
  const analysis=latestAnalysisResult()
  if(!analysis){
    notice('先にAI提案を作成してください。')
    return
  }
  const recommendations=proposalDraftRecommendations(route)
  if(!recommendations.length){
    notice('この分類でdraft生成できるAI提案がありません。')
    return
  }
  const job=await enqueueLpJob('apply_to_draft',{
    push:true,
    publish_preview_folder:true,
    html_executor:'codex',
    version_slug:draftVersionStamp('ui'),
    ai_analysis_result_id:analysis.id,
    draft_source:'ai_analysis_recommendations',
    route,
    override_recommendations:recommendations,
  })
  if(job){
    notice('AI提案からdraft生成ジョブを投入しました。')
    go('execution')
  }
}
async function submitDraftRevisionInstruction(){
  const input=document.querySelector('[data-draft-revision-instruction]')
  const instruction=(input?.value||'').trim()
  if(!instruction){ notice('修正内容を入力してください。'); return }
  const analysis=latestAnalysisResult()
  const latest=latestApplyJob()
  if(hasActiveJobType('apply_to_draft')){ notice('draft生成中です。完了まで再生成できません。'); return }
  if(hasActiveJobType('publish_version')){ notice('本番反映中です。完了までdraft再生成できません。'); return }
  if(!analysis){ notice('元になるAI提案がありません。先にAI提案を作成してください。'); return }
  const recommendations=proposalDraftRecommendations('all')
  const job=await enqueueLpJob('apply_to_draft',{
    push:true,
    publish_preview_folder:true,
    html_executor:'codex',
    version_slug:draftVersionStamp('revise'),
    ai_analysis_result_id:analysis.id,
    draft_source:'manual_revision_instruction',
    route:'manual_revision',
    source_draft_job_id:latest?.id||null,
    source_draft_commit_sha:latest?.commit_sha||artifactForJob(latest)?.commit_sha||null,
    manual_instruction:instruction,
    override_recommendations:recommendations,
  })
  if(job){
    if(input) input.value=''
    notice('修正指示をdraft再生成ジョブとして投入しました。ステータスで進行状況を確認できます。')
    await loadDetailData(true)
    go('execution')
  }
}
function enhancedSummary(){
  const row=detailState.overview||getSelectedDashboardRow()
  const gaScore=standardGa4Scores()
  const score=gaScore.hasData?gaScore.overall:computeHealthScore(row)
  const publish=publishState(row)
  const previewUrl=lpPreviewUrl(row)
  const cvr=gaScore.totals.sessions>0?gaScore.totals.conversions/gaScore.totals.sessions:0
  return enhancedDetailContext('detail')+`<div class="summary-page"><div class="summary-preview panel"><div class="summary-preview-head"><div><span>LIVE LP PREVIEW</span><h2>実際のLPプレビュー</h2></div><a href="${escapeHtml(previewUrl)}" target="_blank" rel="noopener">別タブで開く ↗</a></div><iframe sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox" class="summary-preview-frame" src="${escapeHtml(previewUrl)}" title="${escapeHtml(row?.lp_name||'LP')} のプレビュー" loading="lazy"></iframe></div><div class="summary-side"><section class="summary-score-card"><div><span>現状スコア</span><h2>LPヘルススコア</h2></div><div class="summary-score-gauge" style="--score:${score}"><b>${score}</b><small>/ 100</small></div><div class="summary-score-meta"><span>${publish.label}</span><span>${gaScore.hasData?'GA4標準指標':'GA4未取得'}</span></div></section><section class="panel summary-metrics"><div class="summary-section-heading"><div><span>GA4</span><h2>主要数値</h2></div><small>${gaScore.hasData?'実データ':'未取得'}</small></div><div class="summary-metric-grid"><div><span>Sessions</span><b>${formatCount(gaScore.totals.sessions)}</b></div><div><span>Users</span><b>${formatCount(gaScore.totals.total_users)}</b></div><div><span>Engagement</span><b>${percentLabel(gaScore.engagement)}</b></div><div><span>PV/User</span><b>${gaScore.pageDepth.toFixed(2)}</b></div></div></section><section class="panel summary-conversions"><div class="summary-section-heading"><div><span>CONVERSION</span><h2>標準CV</h2></div><b>${percentLabel(cvr,2)}</b></div><div class="summary-conversion-row"><span>Conversions</span><b>${formatCount(gaScore.totals.conversions)}</b><small>GA4標準指標</small></div><div class="summary-conversion-row"><span>Events</span><b>${formatCount(gaScore.totals.event_count)}</b><small>eventCount</small></div><div class="summary-conversion-row"><span>CTAクリック</span><b>GTM後</b><small>イベント設計待ち</small></div></section></div></div>`
}
function enhancedEditableProposals(){
  return enhancedDetailContext('proposals')+`<div class="improvement-page"><div class="heading-row"><div><div class="eyebrow">IMPROVEMENT DISCOVERY</div><h1>改善点の洗い出し</h1><p class="page-sub">GA,分析のダミー診断をもとに、改善すべき順番と仮説を整理・編集します。</p></div><button class="secondary" onclick="go('analysis')">GA,分析を確認</button></div><section class="improvement-summary"><div><span>診断結果</span><h2>マクロ課題を先に改善</h2><p>読了は一定水準にあるため、構成を大きく変える前に「何を選ぶ理由にするか」を再設計します。</p></div><div><span>今回の目的</span><b>読んだあとに<br>予約したくなる理由をつくる</b></div></section><div class="improvement-proposals">${editableProposals.map((item,index)=>`<section class="improvement-proposal ${item.tone}" data-proposal-id="${item.id}"><div class="improvement-proposal-top"><span class="improvement-priority">${item.priority}</span><span>改善 ${String(index+1).padStart(2,'0')} / 編集可</span></div><label class="proposal-editor"><span>改善内容</span><textarea data-proposal-field="title">${escapeHtml(item.title)}</textarea></label><label class="proposal-editor"><span>数値から見える事実</span><textarea data-proposal-field="evidence">${escapeHtml(item.evidence)}</textarea></label><label class="proposal-editor"><span>改善仮説</span><textarea data-proposal-field="hypothesis">${escapeHtml(item.hypothesis)}</textarea></label><div class="improvement-footer"><span>${item.impact}</span><div class="proposal-actions"><button class="secondary" data-action="save-proposal" data-proposal-id="${item.id}">保存</button><button class="primary" onclick="go('execution')">修正実行へ進める</button></div></div></section>`).join('')}</div></div>`
}
function enhancedRoutedProposals(){
  const row=detailState.overview||getSelectedDashboardRow()
  const analysis=latestAnalysisResult()
  const proposals=currentAiProposalItems()
  const macroCount=proposals.filter(item=>item.route==='macro').length
  const microCount=proposals.filter(item=>item.route==='micro').length
  const created=analysis?.created_at?formatDisplayDate(analysis.created_at):'未作成'
  const metricRange=analysis?.ga4_metric_date_from||analysis?.ga4_metric_date_to?`${analysis.ga4_metric_date_from||'--'} 〜 ${analysis.ga4_metric_date_to||'--'}`:'未記録'
  const summaryTitle=analysis?.diagnosis?.route==='micro'?'ミクロ課題：現LPを細かく改善':analysis?.diagnosis?.route==='measurement'?'計測確認を優先':'AI提案から改善案を選択'
  const proposeJob=latestProposeJob()
  const proposeStatus=proposeStatusSummary(proposeJob)
  const proposing=isActiveJob(proposeJob)
  const proposeLabel=proposing?'Codex用タスク作成中…':analysis?'Codex提案を再作成':'Codex提案を作成'
  return enhancedDetailContext('proposals')+`<div class="improvement-page">${detailState.error?`<div class="ga4-empty">${escapeHtml(detailState.error)}</div>`:''}<div class="heading-row"><div><div class="eyebrow">IMPROVEMENT DISCOVERY</div><h1>改善点の洗い出し</h1><p class="page-sub">GA4実データ・現在のHTML/CSS・ノウハウmdをCodexに渡し、提案を作成してdraft生成へ渡します。</p></div><div class="ga4-actions"><button class="secondary" onclick="go('analysis')">GA,分析を確認</button><button class="secondary" data-action="detail-refresh">状態を更新</button><button class="primary" data-action="vps-propose" ${proposing?'disabled':''}>${proposeLabel}</button></div></div>${workflowStatusPanel('proposal')}<section class="panel section-card"><h2>AI提案作成ステータス</h2><div class="ga4-field-list"><span>対象LP <b>${escapeHtml(row?.lp_name||selected.name)}</b></span><span>folder <b>${escapeHtml(row?.folder_path||'--')}</b></span><span>状態 <b>${statusBadge(proposeStatus.label,proposeStatus.tone)}</b></span><span>詳細 <b>${activeDetailText(proposeStatus.detail,isActiveJob(proposeJob))}</b></span><span>最新job <b>${proposeJob?escapeHtml(proposeJob.id.slice(0,8)):'--'}</b></span><span>作成 <b>${escapeHtml(formatDisplayDate(proposeJob?.created_at))}</b></span></div>${proposeJob?.status==='failed'?`<div class="ga4-empty">失敗理由：${escapeHtml(proposeJob.error_message||'不明')}</div>`:''}${jobProgressHtml(proposeJob)}</section>${!analysis?`<div class="panel ga4-empty">まだAI提案がありません。先に「AI提案を作成」を押してください。</div>`:''}${analysis?`<section class="improvement-summary"><div><span>今回の診断</span><h2>${escapeHtml(summaryTitle)}</h2><p>${escapeHtml(analysis.summary||'AI分析結果から改善案を作成しました。')}</p><small>提案作成: ${escapeHtml(created)} / GA4期間: ${escapeHtml(metricRange)} / model: ${escapeHtml(analysis.model||'heuristic')}</small></div><div><span>今回の目的</span><b>AI提案を<br>draftへ反映</b></div></section>`:''}<div class="route-guide"><div class="route-guide-card ${macroCount?'active':''}"><b>マクロ課題</b><span>別LPを新規制作</span><small>${macroCount}件 / 訴求・コンセプト・差別化・オファー</small></div><i>→</i><div class="route-guide-card ${microCount?'active':''}"><b>ミクロ課題</b><span>現LPを細かく改善</span><small>${microCount}件 / 構成・情報順・CTA・読みやすさ</small></div></div>${proposals.length?`<div class="improvement-proposals">${proposals.map((item,index)=>`<section class="improvement-proposal ${item.tone}" data-proposal-id="${escapeHtml(item.id)}"><div class="improvement-proposal-top"><span class="improvement-priority">${escapeHtml(item.priorityLabel)}</span><span>改善 ${String(index+1).padStart(2,'0')} / 編集可</span></div><span class="proposal-route ${item.route}">${item.route==='macro'?'マクロ：別LPを制作':'ミクロ：現LPを改善'}</span><label class="proposal-editor"><span>改善内容</span><textarea data-proposal-field="title">${escapeHtml(item.title)}</textarea></label><label class="proposal-editor"><span>数値・HTMLから見える事実</span><textarea data-proposal-field="evidence">${escapeHtml(item.evidence)}</textarea></label><label class="proposal-editor"><span>改善仮説</span><textarea data-proposal-field="hypothesis">${escapeHtml(item.hypothesis)}</textarea></label><div class="improvement-footer"><span>${escapeHtml(item.impact)}</span><div class="proposal-actions"><button class="secondary" data-action="save-proposal" data-proposal-id="${escapeHtml(item.id)}">保存</button>${item.route==='macro'?`<button class="primary" data-action="draft-from-proposal" data-route="macro">別LP制作へ進める</button>`:`<button class="primary" data-action="draft-from-proposal" data-route="micro">現LP改善へ進める</button>`}</div></div></section>`).join('')}</div>`:`<div class="panel ga4-empty">AI提案の recommendations がありません。AI提案を再生成してください。</div>`}</div>`
}

function enhancedVersionHistory(){
  const row=detailState.overview||getSelectedDashboardRow()
  const versions=currentVersions()
  const deployments=detailState.deployments||[]
  const timeline=[...versions.map(version=>({date:version.published_at||version.created_at,title:`${version.version_label||version.commit_sha?.slice(0,7)||'version'} を登録`,body:version.change_summary||'変更概要未設定',kind:'version'})),...deployments.map(deploy=>({date:deploy.deployed_at||deploy.created_at,title:`${deploy.status||'deploy'} / ${deploy.commit_sha?.slice(0,7)||'--'}`,body:deploy.public_url||deploy.deploy_url||'URL未設定',kind:'deploy'}))].sort((a,b)=>String(b.date).localeCompare(String(a.date)))
  return enhancedDetailContext('versions')+`<div class="version-history-page"><div class="heading-row"><div><div class="eyebrow">IMPROVEMENT HISTORY</div><h1>改善履歴・バージョン</h1><p class="page-sub">${escapeHtml(row?.lp_name||selected.name)} の全バージョンと、公開・デプロイ履歴を確認します。</p></div><span class="version-history-count">${versions.length} versions</span></div><section class="panel table-panel"><div class="version-history-heading"><div><span>ALL VERSIONS</span><h2>LPの全バージョン</h2></div><small>現行版・過去版・下書きを含む</small></div>${versions.length?`<table class="version-history-table"><thead><tr><th>バージョン</th><th>状態</th><th>変更内容</th><th>ブランチ / Commit</th><th>作成 / 公開</th></tr></thead><tbody>${versions.map(version=>{const status=versionStatus(version);return `<tr><td><b>${escapeHtml(version.version_label||version.commit_sha?.slice(0,7)||'未設定')}</b>${version.is_production?'<small class="version-current">現行LP</small>':''}</td><td>${statusBadge(status.label,status.tone)}</td><td>${escapeHtml(version.change_summary||'変更概要未設定')}</td><td><div class="version-commit"><span>${escapeHtml(version.branch||'--')}</span><small>${escapeHtml(version.commit_sha||'--')}</small></div></td><td><div class="version-dates"><span>作成 ${escapeHtml(formatDisplayDate(version.created_at))}</span><span>公開 ${escapeHtml(formatDisplayDate(version.published_at))}</span></div></td></tr>`}).join('')}</tbody></table>`:`<div class="ga4-empty">バージョン情報がまだありません。</div>`}</section><section class="panel version-timeline"><div class="version-history-heading"><div><span>CHANGELOG</span><h2>改善・公開履歴</h2></div><small>${timeline.length} 件</small></div>${timeline.length?`<ol>${timeline.map(item=>`<li><span class="timeline-dot ${item.kind}"></span><div><b>${escapeHtml(item.title)}</b><p>${escapeHtml(item.body)}</p></div><time>${escapeHtml(formatDisplayDate(item.date))}</time></li>`).join('')}</ol>`:`<div class="ga4-empty">履歴がまだありません。</div>`}</section></div>`
}
function versionImprovementSummary(version){
  const summary=String(version?.change_summary||'').trim()
  if(!summary||summary.startsWith('Imported current live')) return '現行LPを管理対象として初期登録'
  return summary
}
function versionPreviewUrl(version,deployments,row,artifacts=[]){
  const artifact=(artifacts||[]).find(item=>item.commit_sha&&item.commit_sha===version.commit_sha)
  if(artifact?.preview_url) return artifact.preview_url
  const deployment=(deployments||[]).find(item=>item.commit_sha&&item.commit_sha===version.commit_sha)
  const url=deployment?.deploy_url||deployment?.public_url||''
  if(url.includes('dec-site.site')) return lpPreviewUrl(row)
  return url
}
function artifactForVersion(version){
  return (detailState.artifacts||[]).find(item=>item.commit_sha&&item.commit_sha===version?.commit_sha)||null
}
function usageForVersion(version){
  const artifact=artifactForVersion(version)
  const jobId=artifact?.job_id
  if(!jobId) return null
  return (detailState.usageLogs||[]).find(item=>item.job_id===jobId)||null
}
function sourceLabelForArtifact(artifact){
  const source=artifact?.metadata?.draft_source||''
  if(source.includes('ai_analysis_recommendations')) return 'AI分析の改善案'
  if(source.includes('ui_saved_proposals')) return '編集済み改善案'
  if(source.includes('replacement_rule')) return 'AI HTML編集'
  if(source) return source
  return artifact?'AI分析結果':'初期登録 / 手動登録'
}
function analysisSourceLabelForArtifact(artifact){
  const analysisId=artifact?.metadata?.ai_analysis_result_id||artifact?.metadata?.source_analysis_id||''
  const jobId=artifact?.job_id||''
  if(analysisId) return `AI分析 ${String(analysisId).slice(0,8)}`
  if(jobId) return `job ${String(jobId).slice(0,8)}`
  return 'AI未紐づけ'
}
function artifactEditCount(artifact){
  const edits=artifact?.metadata?.applied_edits
  return Array.isArray(edits)?edits.length:0
}
function versionPreviewLabel(version,previewUrl,row){
  if(version?.is_production) return '現行URLを開く'
  if(previewUrl&&row&&previewUrl===lpPreviewUrl(row)) return '現行URLを開く'
  return 'previewを開く'
}
function enhancedPreviewableVersionHistory(){
  const row=detailState.overview||getSelectedDashboardRow()
  const versions=currentVersions()
  const deployments=detailState.deployments||[]
  const timeline=[
    ...versions.map(version=>({
      date:version.published_at||version.created_at,
      title:`${version.version_label||version.commit_sha?.slice(0,7)||'version'} を登録`,
      improvement:versionImprovementSummary(version),
      kind:'version'
    })),
    ...deployments.map(deploy=>{
      const version=versions.find(item=>item.commit_sha&&item.commit_sha===deploy.commit_sha)
      return {
        date:deploy.deployed_at||deploy.created_at,
        title:`${deploy.status||'deploy'} / ${deploy.commit_sha?.slice(0,7)||'--'}`,
        improvement:version?versionImprovementSummary(version):'改善内容はこの公開履歴に未登録です',
        kind:'deploy'
      }
    })
  ].sort((a,b)=>String(b.date).localeCompare(String(a.date)))
  return enhancedDetailContext('versions')+`<div class="version-history-page"><div class="heading-row"><div><div class="eyebrow">IMPROVEMENT HISTORY</div><h1>改善履歴・バージョン</h1><p class="page-sub">${escapeHtml(row?.lp_name||selected.name)} の全バージョン、改善内容、公開履歴を確認します。</p></div><span class="version-history-count">${versions.length} versions</span></div><section class="panel table-panel"><div class="version-history-heading"><div><span>ALL VERSIONS</span><h2>LPの全バージョン</h2></div><small>URLをクリックすると、詳細のサマリーでその版をプレビューできます</small></div>${versions.length?`<table class="version-history-table"><thead><tr><th>バージョン</th><th>状態</th><th>何を改善したか</th><th>プレビューURL</th><th>作成 / 公開</th></tr></thead><tbody>${versions.map(version=>{const status=versionStatus(version);const artifact=artifactForVersion(version);const usage=usageForVersion(version);const previewUrl=versionPreviewUrl(version,deployments,row,detailState.artifacts);return `<tr><td><b>${escapeHtml(version.version_label||version.commit_sha?.slice(0,7)||'未設定')}</b>${version.is_production?'<small class="version-current">現行LP</small>':''}<div class="version-commit"><small>${escapeHtml(version.branch||'--')} / ${escapeHtml(version.commit_sha||'--')}</small></div></td><td>${statusBadge(status.label,status.tone)}</td><td>${escapeHtml(versionImprovementSummary(version))}<div class="version-commit"><small>元: ${escapeHtml(sourceLabelForArtifact(artifact))} / ${escapeHtml(analysisSourceLabelForArtifact(artifact))}</small><small>反映 ${formatCount(artifactEditCount(artifact))}件 / AI ${escapeHtml(costLabel(usage))}</small></div></td><td>${previewUrl?`<button class="secondary version-preview-button" data-action="preview-version" data-preview-url="${escapeHtml(previewUrl)}" data-preview-version-label="${escapeHtml(version.version_label||version.commit_sha?.slice(0,7)||'過去バージョン')}" data-preview-lp-project-id="${escapeHtml(row?.lp_project_id||selectedLpProjectId||'')}">${escapeHtml(versionPreviewLabel(version,previewUrl,row))}</button>`:'<span class="version-no-preview">プレビューURL未発行</span>'}</td><td><div class="version-dates"><span>作成 ${escapeHtml(formatDisplayDate(version.created_at))}</span><span>公開 ${escapeHtml(formatDisplayDate(version.published_at))}</span></div></td></tr>`}).join('')}</tbody></table>`:`<div class="ga4-empty">バージョン情報がまだありません。</div>`}</section><section class="panel version-timeline"><div class="version-history-heading"><div><span>CHANGELOG</span><h2>改善・公開履歴</h2></div><small>${timeline.length} 件</small></div>${timeline.length?`<ol>${timeline.map(item=>`<li><span class="timeline-dot ${item.kind}"></span><div><b>${escapeHtml(item.title)}</b><p><span class="timeline-improvement-label">改善内容</span>${escapeHtml(item.improvement)}</p></div><time>${escapeHtml(formatDisplayDate(item.date))}</time></li>`).join('')}</ol>`:`<div class="ga4-empty">履歴がまだありません。</div>`}</section></div>`
}
function enhancedRoutedExecution(){
  const steps=[
    {step:'01',title:'別LPのコンセプトを決める',detail:'現LPと異なる訴求軸・ターゲット・オファーを定義',status:'作成待ち'},
    {step:'02',title:'別LPの初稿を作成',detail:'新しいファーストビュー、差別化、価格価値の構成で作成',status:'作成待ち'},
    {step:'03',title:'現LPと比較して検証',detail:'GA4・CTA・予約意向を同じ指標で比較',status:'検証待ち'},
  ]
  return enhancedDetailContext('execution')+`<div class="execution-page"><div class="heading-row"><div><div class="eyebrow">IMPLEMENTATION PLAN</div><h1>修正実行</h1><p class="page-sub">診断に応じて、別LPの新規制作または現LPの細かな改善へ進めます。</p></div><button class="secondary" onclick="go('proposals')">改善点を見直す</button></div><section class="execution-route"><div class="execution-route-current"><span>今回の実行方針</span><h2>マクロ課題 → 別LPを新規制作</h2><p>現LPは公開したまま残し、訴求・差別化・オファーを変えた新LPを制作して比較します。</p></div><div class="execution-route-other"><span>ミクロ課題の場合</span><b>現LPを改善</b><small>構成、情報順、CTA、読みやすさを既存LP上で調整</small></div></section><section class="execution-overview"><div><span>現LP</span><b>運用を継続</b><small>比較対象として保持</small></div><div><span>新LP</span><b>v1.0 draft</b><small>別訴求の新規制作</small></div><div><span>公開判定</span><b>比較検証待ち</b><small>GA4で成果を確認</small></div></section><section class="execution-flow"><div class="execution-flow-heading"><div><span>別LPの制作プラン</span><h2>今回の変更内容</h2></div><b>3件</b></div>${steps.map(item=>`<div class="execution-step"><span class="execution-number">${item.step}</span><div><h3>${item.title}</h3><p>${item.detail}</p></div><span class="execution-status">${item.status}</span></div>`).join('')}</section><div class="execution-grid"><section class="panel execution-card"><span>NEW LP PREVIEW</span><h2>新LPの確認用バージョン</h2><div class="execution-preview"><b>v1.0 draft</b><p>現LPとは異なる訴求軸で作成した、新規LPのプレビューを確認します。</p><code>preview / new-concept / v1</code></div><button class="primary">別LPを作成</button></section><section class="panel execution-card"><span>COMPARISON PLAN</span><h2>比較する指標</h2><ul><li>Interest / Read / Action Score</li><li>25%・50%・75%・90% 到達率</li><li>CTAクリック率・予約意向率</li><li>現LPと新LPのCV比較</li></ul><button class="secondary">比較条件を確認</button></section></div></div>`
}
function enhancedDemoProposals(){
  const proposals=[
    {priority:'最優先',title:'「誰に、どんな変化を約束するか」をファーストビューで明確化',evidence:'90%到達 26.7%に対して、CTA率は 8.2%。内容は読まれているが、選ぶ理由が弱い状態です。',hypothesis:'施術メニューの説明より先に、ターゲットが得られる具体的な変化と、選ばれる理由を提示します。',impact:'訴求・ベネフィット',tone:'high'},
    {priority:'優先',title:'他店との違いと価格価値を、比較前に伝える',evidence:'50→75%の継続率が 65.8% と最も低く、比較・納得パートで読了が落ちています。',hypothesis:'実績・独自性・価格に含まれる価値を一つの判断材料として整理し、検討理由を作ります。',impact:'差別化・オファー',tone:'medium'},
    {priority:'次点',title:'下部CTAの直前に、予約前の不安解消を追加',evidence:'下部CTAクリックは 19件。最後まで読んだユーザーの行動転換を補強する余地があります。',hypothesis:'所要時間・来店後の流れ・相談可否をCTA直前に集約し、迷いを減らします。',impact:'クロージング・CTA',tone:'low'},
  ]
  return enhancedDetailContext('proposals')+`<div class="improvement-page"><div class="heading-row"><div><div class="eyebrow">IMPROVEMENT DISCOVERY</div><h1>改善点の洗い出し</h1><p class="page-sub">GA,分析のダミー診断をもとに、改善すべき順番と仮説を整理します。</p></div><button class="secondary" onclick="go('analysis')">GA,分析を確認</button></div><section class="improvement-summary"><div><span>診断結果</span><h2>マクロ課題を先に改善</h2><p>読了は一定水準にあるため、構成を大きく変える前に「何を選ぶ理由にするか」を再設計します。</p></div><div><span>今回の目的</span><b>読んだあとに<br>予約したくなる理由をつくる</b></div></section><div class="improvement-proposals">${proposals.map((item,index)=>`<section class="improvement-proposal ${item.tone}"><div class="improvement-proposal-top"><span class="improvement-priority">${item.priority}</span><span>改善 ${String(index+1).padStart(2,'0')}</span></div><h2>${item.title}</h2><div class="improvement-evidence"><b>数値から見える事実</b><p>${item.evidence}</p></div><div class="improvement-hypothesis"><b>改善仮説</b><p>${item.hypothesis}</p></div><div class="improvement-footer"><span>${item.impact}</span><button class="primary" onclick="go('execution')">この修正を実行へ進める</button></div></section>`).join('')}</div></div>`
}
function enhancedDemoExecution(){
  const steps=[
    {step:'01',title:'訴求コピーを再設計',detail:'ファーストビューに「変化」「対象者」「選ばれる理由」を追加',status:'作成待ち'},
    {step:'02',title:'比較・納得パートを整理',detail:'実績・独自性・価格価値を一つの判断導線に統合',status:'作成待ち'},
    {step:'03',title:'CTA前の不安を解消',detail:'所要時間・流れ・相談可否をCTA直前に追加',status:'作成待ち'},
  ]
  return enhancedDetailContext('execution')+`<div class="execution-page"><div class="heading-row"><div><div class="eyebrow">IMPLEMENTATION PLAN</div><h1>修正実行</h1><p class="page-sub">選択した改善点を、修正バージョン作成から公開確認まで進めます。</p></div><button class="secondary" onclick="go('proposals')">改善点を見直す</button></div><section class="execution-overview"><div><span>実行対象</span><b>マクロ課題の改善</b><small>訴求・差別化・オファーを優先</small></div><div><span>修正バージョン</span><b>v2.0 draft</b><small>公開前のダミー表示</small></div><div><span>公開判定</span><b>確認待ち</b><small>プレビュー確認後に公開</small></div></section><section class="execution-flow"><div class="execution-flow-heading"><div><span>修正プラン</span><h2>今回の変更内容</h2></div><b>3件</b></div>${steps.map(item=>`<div class="execution-step"><span class="execution-number">${item.step}</span><div><h3>${item.title}</h3><p>${item.detail}</p></div><span class="execution-status">${item.status}</span></div>`).join('')}</section><div class="execution-grid"><section class="panel execution-card"><span>PREVIEW</span><h2>確認用バージョン</h2><div class="execution-preview"><b>v2.0 draft</b><p>訴求コピー・比較パート・CTA前の不安解消を反映したプレビューを作成します。</p><code>preview / biyoshitsu-owner-hokago / v2</code></div><button class="primary">プレビューを作成</button></section><section class="panel execution-card"><span>PUBLISH CHECK</span><h2>公開前チェック</h2><ul><li>FVの訴求が対象者に明確か</li><li>差別化と価格価値が伝わるか</li><li>CTA前の不安解消があるか</li><li>モバイルで予約導線が見えるか</li></ul><button class="secondary">確認を依頼する</button></section></div></div>`
}
function enhancedGaAnalysis(){
  const row=detailState.overview||getSelectedDashboardRow()
  const metrics=metricsForActivePeriod()
  const gaScore=standardGa4Scores(metrics)
  const daily=gaScore.daily
  const latestMetric=daily[daily.length-1]
  const channels=channelBreakdown(metrics).slice(0,5)
  const hasData=gaScore.hasData
  const diagnosis=hasData
    ? (gaScore.action<35?'行動改善と計測確認を優先':gaScore.interest<50?'ファーストビュー改善を優先':gaScore.read<50?'読み進めやすさを改善':'小さく検証しながら改善')
    : 'GA4データ取得を先に確認'
  const ctaClicks=Number(row?.cta_clicks_30d||0)
  const lineClicks=Number(row?.line_clicks_30d||0)
  const reservationClicks=Number(row?.reservation_clicks_30d||0)
  const trackedEvents=Number(row?.tracked_events_30d||0)
  const scrollRows=[
    {label:'25%到達',value:Number(row?.scroll_25_30d||0),rate:row?.scroll_25_rate_30d},
    {label:'50%到達',value:Number(row?.scroll_50_30d||0),rate:row?.scroll_50_rate_30d},
    {label:'75%到達',value:Number(row?.scroll_75_30d||0),rate:row?.scroll_75_rate_30d},
    {label:'90%到達',value:Number(row?.scroll_90_30d||0),rate:row?.scroll_90_rate_30d},
  ]
  const hasScrollEvents=scrollRows.some(item=>item.value>0)
  const hasGtmEvents=trackedEvents>0||ctaClicks>0||lineClicks>0||reservationClicks>0||hasScrollEvents
  const insight=hasData
    ? hasGtmEvents
      ? `直近のGA4実データでは、セッション ${formatCount(gaScore.totals.sessions)}、CTAクリック ${formatCount(ctaClicks)}、予約意向クリック ${formatCount(reservationClicks)}、CVR ${percentLabel(gaScore.cvr,2)} です。`
      : `直近のGA4標準指標では、セッション ${formatCount(gaScore.totals.sessions)}、CV ${formatCount(gaScore.totals.conversions)}、CVR ${percentLabel(gaScore.cvr,2)} です。GTMイベントはまだ未取得です。`
    : 'この期間のGA4標準指標がまだありません。GA4接続確認画面で接続テスト・取得を実行してください。'
  const gtmRows=[
    {label:'CTAクリック',value:ctaClicks,rate:row?.cta_click_rate_30d,detail:'cta_click / lp_cta_click'},
    {label:'LINEクリック',value:lineClicks,rate:null,detail:'line_click / line_tap / click_line'},
    {label:'予約意向クリック',value:reservationClicks,rate:row?.reservation_click_rate_30d,detail:'reservation_click / booking_click / reserve_click / hotpepper_click'},
  ]
  return enhancedDetailContext('analysis')+`${detailState.error?`<div class="ga4-empty">${escapeHtml(detailState.error)}</div>`:''}<div class="ga-analysis-page"><div class="heading-row"><div><div class="eyebrow">GA4 / LP DIAGNOSIS</div><h1>GA,分析</h1><p class="page-sub">GA4標準指標とGTMイベントから、LP別の行動指標を表示します。</p></div><button class="secondary" data-action="analyze-run">AI分析を更新</button></div>${hasData?'':`<div class="ga-demo-note">GA4 DATA 未取得　接続確認画面でデータ取得を実行してください</div>`}<div class="ga-kpi-grid"><section class="ga-kpi"><span>セッション</span><strong>${formatCount(gaScore.totals.sessions)}</strong><small>ユーザー ${formatCount(gaScore.totals.total_users)}</small></section><section class="ga-kpi"><span>エンゲージメント率</span><strong>${percentLabel(gaScore.engagement)}</strong><small>GA4標準 engagementRate</small></section><section class="ga-kpi"><span>PV / User</span><strong>${gaScore.pageDepth.toFixed(2)}</strong><small>読み進みの代替指標</small></section><section class="ga-kpi"><span>CV / CVR</span><strong>${formatCount(gaScore.totals.conversions)}</strong><small>${percentLabel(gaScore.cvr,2)}</small></section></div><div class="ga-score-grid"><section class="ga-score-card"><span>INTEREST SCORE</span><strong>${gaScore.interest}</strong><b>興味：${scoreLabel(gaScore.interest)}</b><small>エンゲージメント率 + PV/User</small></section><section class="ga-score-card"><span>READ PROXY SCORE</span><strong>${gaScore.read}</strong><b>読了代替：${scoreLabel(gaScore.read)}</b><small>GTM前はPV/Userで代替</small></section><section class="ga-score-card action"><span>ACTION SCORE</span><strong>${gaScore.action}</strong><b>行動：${scoreLabel(gaScore.action)}</b><small>${hasGtmEvents?'GTMイベント + 標準CV':'標準 conversions / sessions'}</small></section></div><section class="ga-diagnosis"><div><span>診断</span><h2>${escapeHtml(diagnosis)}</h2><p>${escapeHtml(insight)}</p></div><div class="ga-diagnosis-priority"><span>優先順位</span><ol><li>GA4標準CVとCVR</li><li>エンゲージメント率</li><li>登録済みイベントのCTA・予約・スクロール</li></ol></div></section><div class="ga-analysis-grid"><section class="panel ga-analysis-card"><div class="ga-card-heading"><div><span>STANDARD GA4 TREND</span><h2>日別CV推移</h2></div><b>${latestMetric?.metric_date||row?.last_metric_date||'未取得'}</b></div><div class="chart">${renderMiniTrendSvg(daily.map(item=>item.conversions))}</div><p class="ga-insight">GTM前は標準の conversions を行動指標にします。CVが0の場合は、LP改善と同時にコンバージョン設定の確認が必要です。</p></section><section class="panel ga-analysis-card"><div class="ga-card-heading"><div><span>SOURCE / MEDIUM</span><h2>流入別の実績</h2></div><b>${formatCount(gaScore.totals.sessions)} sessions</b></div>${channels.length?`<div class="ga-cta-list">${channels.map(item=>`<div class="ga-cta-row"><span>${escapeHtml(item.source_medium)}</span><div class="ga-progress"><i style="width:${Math.min(100,gaScore.totals.sessions?item.sessions/gaScore.totals.sessions*100:0)}%"></i></div><b>${formatCount(item.sessions)}<small>CV ${formatCount(item.conversions)}</small></b></div>`).join('')}</div>`:`<div class="ga4-empty">流入データがありません。</div>`}<p class="ga-insight">流入元ごとの温度感とLP冒頭の訴求が合っているかを確認します。</p></section></div><section class="panel ga-analysis-card"><div class="ga-card-heading"><div><span>SCROLL DEPTH</span><h2>どこまで読まれたか</h2></div><b>${hasScrollEvents?'実データ':'未取得'}</b></div><div class="ga-cta-list">${scrollRows.map(item=>`<div class="ga-cta-row"><span>${escapeHtml(item.label)}</span><div class="ga-progress"><i style="width:${Math.min(100,Number(item.rate||0))}%"></i></div><b>${item.rate===null||item.rate===undefined?'--':`${Number(item.rate).toFixed(1)}%`}<small>${formatCount(item.value)}人</small></b></div>`).join('')}</div><p class="ga-insight">クライアント側が用意したスクロールイベント名をGA4確認画面に登録すると、25/50/75/90%到達をLP別に表示します。</p></section><section class="panel ga-analysis-card"><div class="ga-card-heading"><div><span>GTM EVENTS</span><h2>CTA・LINE・予約意向</h2></div><b>${hasGtmEvents?'実データ':'未取得'}</b></div><div class="ga-cta-list">${gtmRows.map(item=>`<div class="ga-cta-row"><span>${escapeHtml(item.label)}</span><div class="ga-progress"><i style="width:${Math.min(100,gaScore.totals.sessions?Number(item.value||0)/gaScore.totals.sessions*100:0)}%"></i></div><b>${formatCount(item.value)}<small>${item.rate===null||item.rate===undefined?'率 --':`${Number(item.rate).toFixed(2)}%`} / ${escapeHtml(item.detail)}</small></b></div>`).join('')}</div><p class="ga-insight">GTMでイベント名を合わせると、同期後にこの画面へLP別のクリック実数が反映されます。</p></section></div>`
}
function enhancedExecution(){
  const row=detailState.overview||getSelectedDashboardRow()
  const analysis=latestAnalysisResult()
  const recommendations=analysisListItems(analysis?.recommendations)
  const jobs=detailState.jobs||[]
  const latestApply=latestApplyJob()
  const latestSuccessfulApply=latestSuccessfulApplyJob()
  const displayDraftJob=latestApply?.status==='succeeded'?latestApply:latestSuccessfulApply
  const successfulDraft=Boolean(displayDraftJob)
  const draftArtifact=successfulDraft?(artifactForJob(displayDraftJob)||latestDraftArtifact()):null
  const usage=usageForJob(latestApply)
  const draftVersion=versionForJob(displayDraftJob,draftArtifact)
  const status=draftStatusSummary(latestApply)
  const draftUrl=successfulDraft?draftPreviewUrlFor(displayDraftJob,draftArtifact):''
  const githubUrl=successfulDraft?(draftArtifact?.metadata?.github_branch_url||displayDraftJob?.payload?.github_branch_url||''):''
  const edits=appliedEditsList(draftArtifact)
  const recommendationSourceJob=displayDraftJob||latestApply
  const executionRecommendations=Array.isArray(recommendationSourceJob?.payload?.override_recommendations)&&recommendationSourceJob.payload.override_recommendations.length?analysisListItems(recommendationSourceJob.payload.override_recommendations):recommendations
  const sourceAnalysisId=recommendationSourceJob?.payload?.ai_analysis_result_id||analysis?.id||''
  const approved=Boolean(draftVersion?.change_summary&&String(draftVersion.change_summary).startsWith('[承認済みdraft]'))
  const latestPublish=latestPublishJobForDraft(displayDraftJob,draftArtifact)
  const activeApply=hasActiveJobType('apply_to_draft')
  const activePublish=Boolean(latestPublish&&isActiveJob(latestPublish))||hasActiveJobType('publish_version')
  const productionPublished=Boolean(latestSuccessfulPublishJobForDraft(displayDraftJob,draftArtifact))
  const productionStatusLabel=productionPublished?'本番反映済み':activePublish?'本番反映中':approved?'承認済み / 未反映':'未反映'
  const publishButtonLabel=productionPublished?'本番反映済み':activePublish?'本番反映中':'本番へ反映'
  const revisionButtonLabel=activeApply?'draft生成中':activePublish?'本番反映中':'修正指示でdraftを再生成'
  const canPublish=Boolean(displayDraftJob?.status==='succeeded'&&draftArtifact?.commit_sha&&!activePublish&&!productionPublished)
  const canSubmitRevision=Boolean(!activeApply&&!activePublish)
  const previewBody=draftUrl
    ? `<div class="summary-preview execution-preview-live"><iframe sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox" class="summary-preview-frame" src="${escapeHtml(draftUrl)}" title="draft preview" loading="lazy"></iframe></div>`
    : `<div class="ga4-empty">draft生成が完了すると、ここにプレビューを表示します。処理中は古いpreviewを表示しません。</div>`
  return enhancedDetailContext('execution')+`${detailState.error?`<div class="ga4-empty">${escapeHtml(detailState.error)}</div>`:''}<div class="heading-row"><div><div class="eyebrow">IMPLEMENTATION</div><h1>修正実行</h1><p class="page-sub">改善案をdraftへ反映したあと、プレビューを確認して本番反映するか、修正内容を指示します。</p></div><div class="ga4-actions"><button class="secondary" data-action="detail-refresh">状態を更新</button></div></div>${workflowStatusPanel('draft')}<div class="dashboard-grid"><section class="panel section-card"><h2>draft生成ステータス</h2><div class="ga4-field-list"><span>状態 <b>${statusBadge(status.label,status.tone)}</b></span><span>詳細 <b>${activeDetailText(status.detail,isActiveJob(latestApply))}</b></span><span>最新job <b>${latestApply?escapeHtml(latestApply.id.slice(0,8)):'--'}</b></span><span>作成 <b>${escapeHtml(formatDisplayDate(latestApply?.created_at))}</b></span><span>AIコスト <b>${escapeHtml(costLabel(usage))}</b></span></div>${latestApply?.status==='failed'?`<div class="ga4-empty">失敗理由：${escapeHtml(latestApply.error_message||'不明')}</div>`:''}${jobProgressHtml(latestApply)}</section><section class="panel section-card"><h2>次の操作</h2><div class="ga4-field-list compact"><span>preview URL <b>${draftUrl?`<a href="${escapeHtml(draftUrl)}" target="_blank" rel="noopener">別タブで開く</a>`:(latestApply?.status==='running'?'生成中':'未発行')}</b></span><span>GitHub branch <b>${githubUrl?`<a href="${escapeHtml(githubUrl)}" target="_blank" rel="noopener">開く</a>`:'未作成'}</b></span><span>commit <b>${escapeHtml(draftArtifact?.commit_sha||latestApply?.commit_sha||'--')}</b></span><span>本番反映 <b>${escapeHtml(productionStatusLabel)}</b></span></div><div class="ga4-actions stack"><button class="primary" data-action="publish-approved-draft" ${canPublish?'':'disabled'}>${escapeHtml(publishButtonLabel)}</button></div><label class="proposal-editor"><span>修正内容を指示</span><textarea data-draft-revision-instruction placeholder="例：ヒーロー見出しを強くしすぎず、40代向けの安心感を前に出す。LINE CTAの前にHot Pepper予約との違いを短く説明する。"></textarea></label><button class="secondary" data-action="submit-draft-revision" ${canSubmitRevision?'':'disabled'}>${escapeHtml(revisionButtonLabel)}</button>${!canSubmitRevision?`<div class="ga4-empty">処理中は二重実行を防ぐため、再生成できません。</div>`:''}<p class="page-sub">プレビューで問題なければ本番へ反映します。直したい場合はこの欄に指示を書き、API経由でdraft再生成ジョブを投入します。</p></section><section class="panel section-card"><h2>反映された改善内容</h2>${edits.length?`<ul class="mini-list">${edits.map(item=>`<li><span>${escapeHtml(item.target_area||item.type||'edit')}<br><small>${escapeHtml(item.type||'')}</small></span><b>${escapeHtml(item.title||item.label||item.after||'変更内容未記録')}</b></li>`).join('')}</ul>`:`<div class="ga4-empty">まだ反映ログがありません。</div>`}</section></div><section class="panel section-card"><div class="summary-preview-head"><div><span>DRAFT PREVIEW</span><h2>プレビュー表示</h2></div>${draftUrl?`<a href="${escapeHtml(draftUrl)}" target="_blank" rel="noopener">別タブで開く ↗</a>`:''}</div>${latestApply&&displayDraftJob&&latestApply.id!==displayDraftJob.id?`<div class="ga4-empty">最新jobは${escapeHtml(jobStatusLabel(latestApply.status))}です。プレビューには直近で成功したdraft ${escapeHtml(displayDraftJob.id.slice(0,8))} を表示しています。</div>`:''}${previewBody}</section><section class="panel section-card"><h2>draftへ渡した修正対象</h2>${sourceAnalysisId?`<div class="version-commit"><small>AI分析: ${escapeHtml(String(sourceAnalysisId).slice(0,8))}</small></div>`:''}${executionRecommendations.length?`<ul class="mini-list">${executionRecommendations.map(item=>`<li><span>${escapeHtml(item.title)}</span><b>${escapeHtml(item.body||item.detail||item.expected_effect||'')}</b></li>`).join('')}</ul>`:`<div class="ga4-empty">先に「改善点の洗い出し」から「現LP改善へ進める」を実行してください。</div>`}</section><section class="panel table-panel"><div class="heading-row"><div><h2>VPSジョブ</h2><p class="page-sub">処理中、成功、失敗理由、commitを確認できます。</p></div></div>${jobs.length?`<table><thead><tr><th>種別</th><th>状態</th><th>結果 / 失敗理由</th><th>Preview</th><th>作成</th></tr></thead><tbody>${jobs.slice(0,10).map(job=>`<tr><td><div class="lp-name">${escapeHtml(job.job_type)}</div></td><td>${statusBadge(jobStatusLabel(job.status),jobStatusTone(job.status))}</td><td>${escapeHtml(job.result_summary||job.error_message||'処理待ち')}</td><td>${draftPreviewUrlFor(job,artifactForJob(job))?`<a href="${escapeHtml(draftPreviewUrlFor(job,artifactForJob(job)))}" target="_blank" rel="noopener">開く</a>`:'--'}<div class="ga4-field-list compact"><span>${escapeHtml(job.git_branch||'--')}</span><span>${escapeHtml(job.commit_sha||'--')}</span></div></td><td>${escapeHtml(formatDisplayDate(job.created_at))}</td></tr>`).join('')}</tbody></table>`:`<div class="ga4-empty">VPSジョブはまだありません。</div>`}</section>`
}
function enhancedButtons(){
  document.querySelectorAll('[data-action]').forEach(button=>{
    button.onclick=event=>{
      const action=button.dataset.action
      if(demoMenus[page])return
      if(action==='detail'){
        if(button.dataset.lpId) setSelectedLpFromId(button.dataset.lpId)
        else selected=lps.find(item=>item.name===button.dataset.name)||selected
        go('detail')
      }
      else if(action==='open-client'){
        if(button.dataset.clientId) setSelectedClientFromId(button.dataset.clientId)
        else selected=lps.find(item=>item.client===button.dataset.client)||selected
        go('client')
      }
      else if(action==='customer-save'){saveCustomerInfo()}
      else if(action==='customer-retry'){const id=getSelectedDashboardRow()?.client_id;delete customerState.records[id];delete customerState.errors[id];renderWithDetailMenu()}
      else if(action==='alert-open'){setSelectedLpFromId(button.dataset.lpId);if(button.dataset.target==='google-setup')openGoogleSetup();else go(button.dataset.target)}
      else if(action==='analyze-run'){ runLpAnalysis() }
      else if(action==='vps-propose'){ requestCodexProposal() }
      else if(action==='vps-apply-draft'){ enqueueLpJob('apply_to_draft',{push:true,html_executor:'codex'}) }
      else if(action==='client-add'){onboardingState.step=1;onboardingState.values={};onboardingState.zipFile=null;onboardingState.zipMessage='';onboardingState.zipError=false;onboardingState.message='';onboardingState.error='';onboardingState.conflictClient=null;go('client-onboarding')}
      else if(action==='client-setup'){if(button.dataset.lpId)setSelectedLpFromId(button.dataset.lpId);openGoogleSetup()}
      else if(action==='lp-add-copy'){ createLpVariant('copy_current_lp') }
      else if(action==='lp-add-template'){ createLpVariant('template') }
      else if(action==='lp-archive'){ archiveLpVariant(button.dataset.lpId) }
      else if(action==='detail-refresh'){ loadDetailData(true) }
      else if(action==='dashboard-refresh'){ loadDashboardData(true) }
      else if(action==='api-log-refresh'){ loadApiLogData(true) }
      else if(action==='user-settings-refresh'){ loadUserSettingsData(true) }
      else if(action==='user-select'){ uiState.selectedAccessUserId=button.dataset.userId||''; renderWithDetailMenu() }
      else if(action==='ga4-refresh'){ loadGa4AdminData(true) }
      else if(action==='ga4-discover'){ discoverGa4Candidates(button.dataset.lpId) }
      else if(action==='ga4-save'){ saveGa4Config(button.dataset.lpId) }
      else if(action==='ga4-sync'){ runGa4Action(button.dataset.lpId) }
      else if(action==='user-save'){ saveManagedUser(button) }
      else if(action==='user-delete'){ deleteManagedUser(button) }
      else if(action==='save-proposal'){ saveProposalDraft(button.dataset.proposalId) }
      else if(action==='draft-from-proposal'){ startDraftFromSavedProposals(button.dataset.route||'macro') }
      else if(action==='approve-draft'){ approveLatestDraft() }
      else if(action==='publish-approved-draft'){ publishApprovedDraft() }
      else if(action==='submit-draft-revision'){ submitDraftRevisionInstruction() }
      else if(action==='preview-version'){
        selectedVersionPreview={
          url:button.dataset.previewUrl,
          versionLabel:button.dataset.previewVersionLabel||'過去バージョン',
          lpProjectId:button.dataset.previewLpProjectId||selectedLpProjectId
        }
        go('detail')
      }
      else if(action==='publish'){go('execution')}
      else if(action==='rollback'){ notice('ロールバック操作の実行基盤は VPS 導入後に接続します。') }
      else if(action==='new'){ notice('新規作成フローの UI は整備済みです。実ファイル複製は VPS 導入後に接続します。') }
      else { notice('この操作は未実装（デモ）です。') }
    }
  })
  document.querySelectorAll('select[data-action="ga4-property-select"]').forEach(select=>{select.onchange=()=>{
    const config=ga4AdminState.configs[select.dataset.lpId]
    const candidate=select.value===''?null:config?.candidates[Number(select.value)]
    if(candidate){
      setGa4ConfigValue(select.dataset.lpId,'propertyId',candidate.propertyId)
      setGa4ConfigValue(select.dataset.lpId,'measurementId',candidate.measurementId||'')
    }
    if(page==='ga4-admin') renderWithDetailMenu()
  }})
  for(const [action,key] of [['ga4-property-id-input','propertyId'],['ga4-measurement-id-input','measurementId'],['ga4-gtm-container-input','gtmContainerId']]){
    document.querySelectorAll('input[data-action="'+action+'"]').forEach(input=>{input.oninput=()=>setGa4ConfigValue(input.dataset.lpId,key,input.value)})
  }
  document.querySelectorAll('input[data-action="ga4-active-input"]').forEach(input=>{input.onchange=()=>setGa4ConfigValue(input.dataset.lpId,'isActive',input.checked)})
  document.querySelectorAll('input[data-action="ga4-page-path-input"]').forEach(input=>{input.oninput=()=>{setGa4ConfigValue(input.dataset.lpId,'pagePath',input.value)}})
  document.querySelectorAll('textarea[data-action="ga4-event-mapping-input"]').forEach(input=>{input.oninput=()=>setGa4EventMapping(input.dataset.lpId,input.dataset.mappingKey,input.value)})
  document.querySelectorAll('select[data-action="api-log-level"]').forEach(select=>{select.onchange=()=>{uiState.apiLogLevel=select.value;renderWithDetailMenu()}})
  document.querySelectorAll('input[data-action="api-log-query"]').forEach(input=>{input.oninput=()=>{uiState.apiLogQuery=input.value;renderWithDetailMenu()}})
  document.querySelectorAll('input[data-action="user-search"]').forEach(input=>{input.oninput=()=>{uiState.userSearchQuery=input.value;renderWithDetailMenu()}})
  document.querySelectorAll('select[data-user-role]').forEach(select=>{
    select.onchange=()=>{
      if(select.dataset.userRoleMode==='new'){
        uiState.newUserRole=select.value
      }
      syncUserProjectPanel(select.closest('[data-user-editor]'),select.value)
    }
  })
}
function enhancedRenderWithDetailMenu(){
  const auth=currentAuth()
  const views={'google-mcp-connect':googleMcpConnectView,'mcp-connections':mcpConnectionsView,'google-setup':googleSetupView,'client-onboarding':clientOnboarding,dashboard:enhancedDashboard,production,lps:enhancedList,'ga4-admin':ga4Admin,'api-logs':enhancedApiLogsAdmin,'user-settings':userSettingsAdmin,client:enhancedClientHome,detail:enhancedDetail,analysis:enhancedAnalysis,proposals:enhancedProposals,execution:enhancedExecution,versions:enhancedVersions,history:enhancedHistory,'initial-production':initialProduction,'customer-info':registeredCustomerInfo,'initial-settings':initialSettings,'lp-variants':enhancedLpVariants,'meta-ads':metaAds,'google-ads':googleAds,alerts:registeredAlerts,hq,settings:operationalSettings}
  page=location.hash.replace('#','')||'lps'
  if((page==='ga4-admin'||page==='api-logs'||page==='user-settings')&&!auth.isAdmin){
    page='dashboard'
    location.hash='dashboard'
  }
  pageEl.innerHTML=renderMenuDemo((views[page]||list)(),page)
  if(needsDashboardData(page)) loadDashboardData()
  if(['detail','analysis','proposals','execution','versions','history'].includes(page)) loadDetailData()
  if(page==='ga4-admin') loadGa4AdminData()
  if(page==='api-logs') loadApiLogData()
  if(page==='user-settings') loadUserSettingsData()
  const labels={dashboard:'管理者画面 / ダッシュボード',production:'新規LP制作一覧',lps:'管理者画面 / クライアント一覧','ga4-admin':'管理者画面 / GA4接続確認','api-logs':'管理者画面 / APIログ','user-settings':'管理者画面 / ユーザー設定',client:'個別クライアント画面 / 概要',detail:'LP詳細 / サマリー','initial-production':'個別クライアント画面 / 初期LP制作','customer-info':'個別クライアント画面 / 顧客情報','initial-settings':'個別クライアント画面 / 初期設定','lp-variants':'個別クライアント画面 / LP一覧','meta-ads':'個別クライアント画面 / META広告','google-ads':'個別クライアント画面 / Google広告',analysis:'LP詳細 / GA,分析',proposals:'LP詳細 / 改善点の洗い出し',execution:'LP詳細 / 修正実行',versions:'LP詳細 / バージョン管理',history:'LP詳細 / 公開履歴',alerts:'管理者画面 / アラート',hq:'管理者画面 / 本部管理',settings:'管理者画面 / 設定'}
  crumb.innerHTML=`LP管理 <span>/</span> ${(page==='mcp-connections'?'AI・MCP接続':labels[page])||labels.lps}${demoMenus[page]?'（デモ）':''}`
  document.querySelectorAll('[data-page]').forEach(link=>link.classList.toggle('active',link.dataset.page===page))
  document.querySelectorAll('[data-detail-page]').forEach(link=>link.classList.toggle('active',link.dataset.detailPage===page))
  const adminPages=['mcp-connections','google-setup','client-onboarding','dashboard','lps','ga4-admin','api-logs','user-settings','alerts','production','hq','settings']
  document.querySelector('.nav').classList.toggle('page-mode-hidden',!adminPages.includes(page))
  document.querySelector('.detail-nav').classList.toggle('page-mode-hidden',adminPages.includes(page))
  document.querySelector('.lp-select').classList.toggle('page-mode-hidden',adminPages.includes(page))
  document.querySelector('.hq-nav-link').classList.toggle('page-mode-hidden',!hqEnabled)
  const ga4AdminLink=document.querySelector('[data-page="ga4-admin"]')
  if(ga4AdminLink) ga4AdminLink.style.display=auth.isAdmin&&viewerRole!=='client'?'':'none'
  const apiLogLink=document.querySelector('[data-page="api-logs"]')
  if(apiLogLink) apiLogLink.style.display=auth.isAdmin&&viewerRole!=='client'?'':'none'
  const userSettingsLink=document.querySelector('[data-page="user-settings"]')
  if(userSettingsLink) userSettingsLink.style.display=auth.isAdmin&&viewerRole!=='client'?'':'none'
  const alertCount=operationalAlerts().length
  document.querySelectorAll('[data-page="alerts"] b,#alertCount').forEach(badge=>{badge.textContent=String(alertCount);badge.hidden=alertCount===0})
  enhancedSyncLpPicker()
  enhancedButtons()
  bindOnboardingDropzone()
  const sourceSelect=document.querySelector('[data-onboard="source"]')
  if(sourceSelect)sourceSelect.onchange=()=>{onboardingCapture();document.querySelector('[data-onboarding-zip]').hidden=sourceSelect.value==='sample';document.querySelector('[data-onboarding-sample]').hidden=sourceSelect.value!=='sample'}
  document.querySelectorAll('[data-onboarding-action]').forEach(b=>b.onclick=()=>onboardingAction(b.dataset.onboardingAction))
  bindProductionActions()
  syncDetailAutoRefresh()
}
syncLpPicker = enhancedSyncLpPicker
dashboard = enhancedDashboard
apiLogsAdmin = enhancedApiLogsAdmin
list = enhancedList
clientHome = enhancedClientHome
lpVariants = enhancedLpVariants
function enhancedJapaneseSummary(){
  const row=detailState.overview||getSelectedDashboardRow()
  const preview=selectedVersionPreview
  const defaultPreviewUrl=lpPreviewUrl(row)
  let summary=enhancedSummary()
  if(preview?.url){
    summary=summary
      .replace('実際のLPプレビュー',`${escapeHtml(preview.versionLabel)} のプレビュー`)
      .replaceAll(escapeHtml(defaultPreviewUrl),escapeHtml(preview.url))
  }
  return summary
    .replace('Sessions</span>','セッション数</span>')
    .replace('Users</span>','ユーザー数</span>')
    .replace('Engagement</span>','エンゲージメント率</span>')
}
detailContext = enhancedDetailContext
enhancedDetail = enhancedJapaneseSummary
detail = enhancedDetail
enhancedAnalysis = enhancedGaAnalysis
enhancedProposals = enhancedRoutedProposals
enhancedExecution = enhancedExecution
enhancedVersions = enhancedPreviewableVersionHistory
analysis = enhancedAnalysis
proposals = enhancedProposals
versions = enhancedVersions
history = enhancedHistory
buttons = enhancedButtons
renderWithDetailMenu = enhancedRenderWithDetailMenu
viewerMode.addEventListener('change',event=>{viewerRole=event.target.value; renderWithDetailMenu(); if(viewerRole==='client') go('detail');});
lpPicker.addEventListener('change',event=>{if(!currentDashboardRows().some(row=>row.lp_project_id===event.target.value))return;setSelectedLpFromId(event.target.value);renderWithDetailMenu();});
window.addEventListener('hashchange',()=>{stopDetailAutoRefresh();renderWithDetailMenu()});
renderWithDetailMenu();



function onboardingErrorMessage(error){
 const message=String(error?.message||error||'処理に失敗しました。')
 if(error?.code==='23505'||message.includes('clients_slug_key'))return 'このURL名は既に使われています。既存クライアントを開くか、戻って別のURL名に変更してください。'
 return message
}
async function checkOnboardingSlug(slug){
 onboardingState.conflictClient=null
 const {data,error}=await currentAuth().supabase.from('clients').select('id,name,slug').eq('slug',slug).maybeSingle()
 if(error)throw error
 if(data){onboardingState.conflictClient=data;throw new Error(`URL名「${slug}」は「${data.name}」で登録済みです。既存クライアントを開くか、戻って別のURL名に変更してください。`)}
}
async function onboardingApi(action,payload={}){
 const auth=currentAuth();const session=await auth.supabase.auth.getSession()
 const response=await fetch('/.netlify/functions/ailp-onboarding',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action,payload,access_token:session.data.session?.access_token})})
 const result=await response.json();if(result.error==='VPS APIが未設定です。')return onboardingDirect(action,payload);if(!response.ok||!result.ok)throw new Error(onboardingErrorMessage({message:result.error||'登録に失敗しました。'}));return result
}
function onboardingCapture(){document.querySelectorAll('[data-onboard]').forEach(el=>{if(el.type!=='file')onboardingState.values[el.dataset.onboard]=el.value})}
function onboardingField(key,label,type='text',placeholder=''){return `<label>${label}<input data-onboard="${key}" type="${type}" value="${escapeHtml(onboardingState.values[key]||'')}" placeholder="${escapeHtml(placeholder)}" ${onboardingState.busy?'disabled':''}></label>`}
function openGoogleSetup(){const row=getSelectedDashboardRow();if(!row)return;sessionStorage.setItem('ailp-google-lp',row.lp_project_id);go('google-setup')}
function googleSetupView(){setTimeout(async()=>{const root=document.querySelector('#google-setup-root');if(!root)return;try{const mod=await import('/ailp-management/public/google-setup.js');await loadDashboardData();setSelectedLpFromId(sessionStorage.getItem('ailp-google-lp'));await mod.mount(root,{supabase:currentAuth().supabase,isAdmin:currentAuth().isAdmin,lpId:sessionStorage.getItem('ailp-google-lp')})}catch(e){root.textContent=e.message}},0);return '<div id="google-setup-root">Google接続設定を読み込んでいます…</div>'}
function clientOnboarding(){
 if(!currentAuth().isAdmin)return '<div class="panel ga4-empty">管理者のみ利用できます。</div>'
 const s=onboardingState
 const setupRow=(dashboardState.rows||[]).find(row=>row.lp_project_id===s.lpId)
 const setupPath=escapeHtml(s.values.ga4_page_path||setupRow?.ga4_page_path||(setupRow?.folder_path?'/'+setupRow.folder_path.replace(/^\/+|\/+$/g,'')+'/':s.values.slug?'/'+s.values.slug+'/lp1/':'未設定'))
 const nav=`<p>① クライアント情報 → ② LP追加 → ③ GA4 → ④ GTM</p>`
 let body=''
 if(s.step===1)body=`<h2>① クライアント情報</h2>${onboardingField('name','クライアント名（必須）')}${onboardingField('slug','URL名（必須・英小文字、数字、ハイフン）','text','例：new-salon')}<small>公開先は /URL名/lp1/ です。登録後は変更できません。</small>${onboardingField('contact','担当者（任意）')}${onboardingField('email','メールアドレス（任意）','email')}<button class="primary" data-onboarding-action="next" ${s.busy?'disabled':''}>次へ：LP追加</button>`
 if(s.step===2)body=`<h2>② 最初のLPを追加</h2><label>作成方法<select data-onboard="source" ${s.busy?'disabled':''}><option value="zip" ${s.values.source!=='sample'?'selected':''}>既存LPのZIPをアップロード</option><option value="sample" ${s.values.source==='sample'?'selected':''}>シンプルなサンプルから作成</option></select></label><div data-onboarding-zip ${s.values.source==='sample'?'hidden':''}><div data-zip-dropzone role="button" tabindex="${s.busy?'-1':'0'}" aria-disabled="${s.busy}" aria-label="ZIPファイルをドロップ、またはクリックして選択" style="border:2px dashed #8baee5;border-radius:14px;padding:28px;text-align:center;background:#f4f8ff;cursor:${s.busy?'wait':'pointer'}"><strong>ここにZIPをドロップ</strong><p>またはクリックしてファイルを選択</p><small>ZIP形式・3MB以下・1ファイル</small><input type="file" data-onboard="zip" accept=".zip,application/zip" hidden ${s.busy?'disabled':''}></div><p data-zip-feedback role="status" style="white-space:pre-wrap;color:${s.zipError?'#b42318':'#245b3b'}">${escapeHtml(s.zipMessage||'ファイル未選択')}</p><p>HTML・CSS・JS・画像をまとめたZIPを選択してください。ZIPは3MB以下、展開後30MB・500ファイル以内です。</p><table><thead><tr><th>ファイル・フォルダ</th><th>必須／任意</th><th>説明</th></tr></thead><tbody><tr><td>index.html</td><td><strong>必須</strong></td><td>LP本体です。</td></tr><tr><td>CSSファイル</td><td>任意</td><td>HTML内に書いている場合は不要です。</td></tr><tr><td>JSファイル</td><td>任意</td><td>使わない場合やHTML内に書いている場合は不要です。</td></tr><tr><td>画像ファイル</td><td>任意</td><td>LPで使用している画像を同梱してください。</td></tr><tr><td>フォント・動画など</td><td>任意</td><td>LPから参照している場合は同梱してください。</td></tr></tbody></table><p><strong>HTML・CSSから参照しているローカルファイルは、すべて同梱が必要です。</strong>フォルダ名は自由ですが、参照先と一致させてください。</p><p>CSS・JSを別ファイルに分ける必要はありません。marrのようにHTML内に書いている場合は、次の構成でアップロードできます。</p><pre>index.html  ← 必須\nimages/     ← 使用している画像を同梱</pre><p>index.htmlを含むフォルダをZIPに圧縮します。リンクは相対パスにしてください。PHPなどサーバーで動くプログラムには対応しません。</p><p>サーバーで形式・パス・参照ファイルを検査します。問題があれば不足ファイル名と修正箇所を表示します。</p></div><p data-onboarding-sample ${s.values.source==='sample'?'':'hidden'}>サンプルは編集用のひな型です。ZIPは不要です。公開前にサービス内容・料金・予約先を設定してください。</p><button class="secondary" data-onboarding-action="back" ${s.busy?'disabled':''}>戻る</button> <button class="primary" data-onboarding-action="create" ${s.busy?'disabled':''}>${s.busy?'検査・登録中…':'登録してプレビューを作成'}</button>`
 if(s.step===3)body=`<h2>③ GA4の設定</h2><button class="primary" data-onboarding-action="auto-google">Google接続でGA4・GTMを自動設定</button><p>下の手動設定の代わりに、Google認証からまとめて設定できます。</p><ol><li><a href="https://analytics.google.com/" target="_blank" rel="noopener">Google Analyticsを開く</a>（<a href="https://support.google.com/analytics/answer/9305788?hl=ja" target="_blank" rel="noopener">権限設定の公式手順</a>）。既存プロパティを使用するか、管理画面からプロパティとウェブデータストリームを作成します。</li><li>「管理 → プロパティの詳細」から数字のProperty IDを確認します。</li><li>「管理 → データストリーム → 対象のウェブストリーム」からG-で始まる測定IDを確認します。</li><li>「管理 → プロパティのアクセス管理 → ＋ → ユーザーを追加」で下のサービスアカウントを「閲覧者」として追加します。人への招待とは別の設定です。</li></ol><label>システムのサービスアカウント<div style="display:flex;align-items:center;gap:8px"><input readonly aria-label="サービスアカウント" style="flex:1;min-width:0" value="${escapeHtml(s.serviceEmail||'未取得：管理者に接続用アカウントの設定を依頼してください。')}">${s.serviceEmail?'<button type="button" class="secondary" style="flex:0 0 auto;width:auto;white-space:nowrap" data-onboarding-action="copy">コピー</button>':''}</div></label>${onboardingField('property_id','Property ID（数字）','text','123456789')}${onboardingField('measurement_id','測定ID（G-から始まる）','text','G-XXXXXXXXXX')}<p>Property IDはデータ取得用、測定IDはタグの送信先です。同じプロパティの値を入力してください。</p><button class="primary" data-onboarding-action="ga4-save" ${s.busy?'disabled':''}>保存して接続テスト</button> <button class="secondary" data-onboarding-action="skip-ga4">あとで設定してGTMへ</button>`
 if(s.step===4)body=`<h2>④ GTMでクリック・スクロールを計測</h2><ol><li><a href="https://tagmanager.google.com/" target="_blank" rel="noopener">GTMを開く</a>（<a href="https://support.google.com/tagmanager/answer/7679218?hl=ja" target="_blank" rel="noopener">スクロール設定の公式手順</a>）。クライアントのコンテナに担当者のGoogleアカウントを招待します。公開まで行う担当者には公開権限が必要です。サービスアカウントの招待は不要です。</li><li>GTM-で始まるContainer IDを下に保存します。GTM画面の設置コード2つをLPのhead内とbody開始直後に設置します。IDの保存だけでは設置されません。</li><li>「変数 → 設定」でPage Path・Click URL・Click Text・Scroll Depth Thresholdを有効にします。</li><li>Googleタグを作成し、測定IDを入力して全ページで発火させます。既存タグがあれば二重に作成しません。</li><li>以下のGA4イベントタグとトリガーを作成します。測定IDにはClick URLではなくG-から始まるIDを入力します。</li></ol><table><thead><tr><th>イベント名</th><th>トリガー</th><th>条件・パラメータ</th></tr></thead><tbody><tr><td>ailp_line_click</td><td>クリック：リンクのみ</td><td>Page Path「含む」<code>${setupPath}</code><br>＋ Click URL「含む」<code>line.me</code> または <code>lin.ee</code></td></tr><tr><td>ailp_reservation_click</td><td>クリック：リンクのみ</td><td>Page Path「含む」<code>${setupPath}</code><br>＋ Click URL「含む」実際の予約先URL</td></tr>${[25,50,75,90].map(n=>`<tr><td>ailp_scroll_${n}</td><td>スクロール距離：縦 ${n}%</td><td>Page Path「含む」<code>${setupPath}</code><br>縦方向スクロール ${n}%<br>scroll_percent = ${n}</td></tr>`).join('')}</tbody></table><p>登録済みURLパス：<code>${setupPath}</code>。すべてのトリガーにこのPage Path条件を設定します。LINEは「Page Path ＋ Click URLにline.meを含む」と「Page Path ＋ Click URLにlin.eeを含む」の2つのトリガーを作り、同じLINEイベントタグに割り当てます。1つのトリガー内でline.meとlin.eeを両方必須にしないでください。スクロールは「一部のページ」でPage Path条件を指定します。各パーセントのタグには該当する閾値のトリガーだけを割り当ててください。</p><p>共通パラメータ：page_path = {{Page Path}}。クリックには click_url = {{Click URL}}、click_text = {{Click Text}} を追加します。CTA全体も数える場合だけ ailp_cta_click を追加し、LINE・予約との合計で二重計上しないようにします。</p><ol start="6"><li>「プレビュー」で対象LPを開き、各クリック・深度で正しいタグが1回発火するか確認します。</li><li>GA4のDebugViewで受信を確認し、GTMの「公開」を実行します。</li><li>実データの集計反映後に管理画面のGA4データを更新します。予約クリックは予約完了とは別の指標です。</li></ol>${onboardingField('gtm_id','Container ID','text','GTM-XXXXXXX')}<p>ID保存と実際のタグ設置・発火確認は別です。設定後はLP詳細のプレビューで確認してください。</p><button class="primary" data-onboarding-action="gtm-save" ${s.busy?'disabled':''}>IDを保存</button> <button class="secondary" data-onboarding-action="finish">LP詳細・作成状況を開く</button> <button class="secondary" data-onboarding-action="ga4">GA4設定へ戻る</button>`
 return `<div class="back" onclick="go('lps')">‹ クライアント一覧</div><h1>クライアント追加・設定</h1>${nav}<section class="panel section-card"><div class="ga4-field-list">${body}</div>${s.message?`<p role="status">${escapeHtml(s.message)}${s.busy?loadingDots():''}</p>`:''}${s.error?`<div class="ga4-empty" role="alert" style="white-space:pre-wrap">${escapeHtml(s.error)}${s.conflictClient?'<button class="secondary" data-onboarding-action="existing-client">既存クライアントのLP一覧を開く</button>':''}</div>`:''}</section>`
}
async function onboardingAction(action){
 const s=onboardingState;if(s.busy)return;onboardingCapture();s.error=''
 try{
  if(action==='existing-client'){const existing=s.conflictClient;if(!existing)return;await loadDashboardData(true);const row=dashboardState.rows.find(row=>row.client_id===existing.id);if(row){setSelectedFromRow(row);go('lp-variants');return}throw new Error('このクライアントにはLPがありません。別のURL名で登録するか、管理者に登録状態の確認を依頼してください。')}
  if(action==='auto-google'){sessionStorage.setItem('ailp-google-lp',s.lpId);go('google-setup');return}
  if(action==='next'){if(!s.values.name||! /^[a-z][a-z0-9-]{1,49}$/.test(s.values.slug||''))throw new Error('クライアント名とURL名を入力してください。URL名は英小文字で始め、2〜50文字です。');s.busy=true;s.message='URL名を確認中です…';renderWithDetailMenu();await checkOnboardingSlug(s.values.slug);s.message='';s.step=2}
  if(action==='back')s.step=1
  if(action==='create'){
   if(s.zipChecking)throw new Error('ZIPを検査中です。検査が終わるまでお待ちください。')
   if((s.values.source||'zip')==='zip'&&!s.zipFile)throw new Error('検査OKのZIPファイルを選択してください。')
   s.busy=true;s.message='URL名を確認中です…';renderWithDetailMenu();await checkOnboardingSlug(s.values.slug)
   const source=s.values.source||'zip';let zip=''
   if(source==='zip'){const file=s.zipFile||document.querySelector('[data-onboard="zip"]').files[0];if(!file||!file.name.toLowerCase().endsWith('.zip'))throw new Error('ZIPファイルを選択してください。');if(file.size>3*1024*1024)throw new Error('ZIPは3MB以下に圧縮してください。');zip=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.onerror=reject;r.readAsDataURL(file)})}
   s.busy=true;s.message=source==='sample'?'サンプル用クライアント・LPを登録中です…':'ZIP検査・クライアント登録中です…';renderWithDetailMenu()
   const result=await onboardingApi('create',{...s.values,source,zip});s.lpId=result.lp_project_id;s.step=3;s.message='登録済み。プレビューを作成中です。GA4・GTMの設定を進められます。';await loadDashboardData(true);const selectedRow=dashboardState.rows.find(r=>r.lp_project_id===s.lpId);if(selectedRow)setSelectedFromRow(selectedRow);try{const info=await onboardingApi('info');s.serviceEmail=info.service_email}catch{s.serviceEmail='ailp-management-ga4@ailp-system.iam.gserviceaccount.com'}
  }
  if(action==='copy'){await navigator.clipboard.writeText(s.serviceEmail);notice('コピーしました。')}
  if(action==='ga4-save'||action==='gtm-save'){
   s.busy=true;s.message='設定を保存中…';renderWithDetailMenu();await onboardingApi('settings',{lp_id:s.lpId,...s.values})
   if(action==='ga4-save'){if(!s.values.property_id)throw new Error('接続テストにはProperty IDが必要です。');const today=new Date(),from=new Date();from.setDate(today.getDate()-6);const test=await currentAuth().supabase.functions.invoke('ga4-sync',{body:{lp_project_id:s.lpId,date_from:formatIsoDate(from),date_to:formatIsoDate(today)}});if(test.error)throw test.error;const sync=test.data?.jobs?.[0];if(!sync||sync.status!=='succeeded')throw new Error(sync?.error_message||'GA4接続を確認できませんでした。Property IDと閲覧者権限を確認してください。');s.message='GA4接続・データ取得に成功しました。続いてGTMを設定してください。';s.step=4}else s.message='Container IDを保存しました。LPへのコード設置・プレビューでの発火確認・公開も行ってください。'
  }
  if(action==='skip-ga4')s.step=4
  if(action==='ga4')s.step=3
  if(action==='finish'){go('execution');return}
 }catch(error){s.message='';s.error=onboardingErrorMessage(error)}finally{s.busy=false;renderWithDetailMenu()}
}
async function openClientSetup(){
 const row=getSelectedDashboardRow();onboardingState.lpId=row.lp_project_id;onboardingState.step=3;onboardingState.values={};
 const result=await currentAuth().supabase.from('lp_analytics_settings').select('*').eq('lp_project_id',row.lp_project_id).maybeSingle()
 if(result.data)onboardingState.values={property_id:result.data.ga4_property_id||'',measurement_id:result.data.ga4_measurement_id||'',gtm_id:result.data.gtm_container_id||'',ga4_page_path:result.data.ga4_page_path||''}
 go('client-onboarding');try{onboardingState.serviceEmail=(await onboardingApi('info')).service_email;renderWithDetailMenu()}catch(e){notice(e.message)}
}

async function onboardingDirect(action,p){
 const auth=currentAuth();if(!auth.isAdmin)throw new Error('管理者のみ利用できます。');const db=auth.supabase;
 const checked=async q=>{const r=await q;if(r.error)throw r.error;return r.data}
 if(action==='info')return {ok:true,service_email:'ailp-management-ga4@ailp-system.iam.gserviceaccount.com'}
 if(action==='settings'){
  if(p.property_id&&!/^\d+$/.test(p.property_id))throw new Error('Property IDは数字です。');if(p.measurement_id&&!/^G-[A-Z0-9]+$/.test(p.measurement_id))throw new Error('測定IDを確認してください。');if(p.gtm_id&&!/^GTM-[A-Z0-9]+$/.test(p.gtm_id))throw new Error('Container IDを確認してください。')
  const lp=await checked(db.from('lp_projects').select('folder_path').eq('id',p.lp_id).single());const mappings=defaultEventMappings();for(const key of Object.keys(mappings))mappings[key]=[key.startsWith('scroll_')?'ailp_'+key:key==='cta'?'ailp_cta_click':key==='line'?'ailp_line_click':'ailp_reservation_click'];
  await checked(db.from('lp_analytics_settings').upsert({lp_project_id:p.lp_id,ga4_property_id:p.property_id||null,ga4_measurement_id:p.measurement_id||null,gtm_container_id:p.gtm_id||null,ga4_page_path:`/${lp.folder_path}/`,is_active:Boolean(p.property_id),event_mappings:mappings},{onConflict:'lp_project_id'}));return {ok:true}
 }
 if(action!=='create')throw new Error('不明な操作です。')
 if(!String(p.name||'').trim()||! /^[a-z][a-z0-9-]{1,49}$/.test(p.slug||''))throw new Error('クライアント名とURL名を確認してください。')
 if(!['zip','sample'].includes(p.source))throw new Error('LPの作成方法を選択してください。')
 if(p.source==='zip'){const validator=await import('/ailp-management/public/upload-check.js');validator.checkZip(p.zip)}
 await checkOnboardingSlug(p.slug)
 const client=await checked(db.from('clients').insert({name:p.name.trim(),slug:p.slug,notes:JSON.stringify({contact:p.contact||'',email:p.email||''})}).select('id').single());let lp;const jobId=crypto.randomUUID();
 try{const folder=p.slug+'/lp1';lp=await checked(db.from('lp_projects').insert({client_id:client.id,name:p.name+' LP1',slug:'lp1',folder_path:folder,public_url:'https://dec-site.netlify.app/'+folder+'/',ga4_page_path:'/'+folder+'/',status:'active',lp_number:1,is_primary:true,creation_method:p.source==='zip'?'import':'template'}).select('id').single());const job=await checked(db.from('lp_jobs').insert({id:jobId,lp_project_id:lp.id,job_type:'apply_to_draft',payload:{onboarding:true,source:p.source,upload_input:{source:p.source,zip:p.zip||'',name:p.name}},status:'queued'}).select('*').single());return {ok:true,lp_project_id:lp.id,client_id:client.id,job}}
 catch(error){
  const receipt=await db.from('lp_jobs').select('*').eq('id',jobId).maybeSingle()
  if(receipt.error)throw new Error('登録結果を確認できませんでした。既存クライアントのLP一覧で作成状況を確認してください。')
  if(receipt.data)return {ok:true,job:receipt.data,lp_project_id:lp.id,client_id:client.id}
  const cleanup=await db.from('clients').delete().eq('id',client.id)
  if(cleanup.error)throw new Error('登録を完了できませんでした。登録データが残っているため、既存クライアントの状態を確認してください。')
  throw error
 }
}

function bindOnboardingDropzone(){
 const zone=document.querySelector('[data-zip-dropzone]');if(!zone)return
 const input=zone.querySelector('input[type="file"]'),feedback=document.querySelector('[data-zip-feedback]')
 const report=(text,error=false)=>{onboardingState.zipMessage=text;onboardingState.zipError=error;feedback.textContent=text;feedback.style.color=error?'#b42318':'#245b3b'}
 const select=async files=>{
  if(onboardingState.busy)return
  const ticket=(onboardingState.zipCheckTicket||0)+1;onboardingState.zipCheckTicket=ticket
  onboardingState.zipFile=null;onboardingState.zipChecking=false;input.value=''
  if(files.length!==1){report('ZIPファイルを1つだけ選択してください。',true);return}
  const file=files[0]
  if(!/\.zip$/i.test(file.name)){report('ZIP形式のファイルを選択してください。',true);return}
  if(file.size>3*1024*1024){report('ZIPは3MB以下に圧縮してください。',true);return}
  const label=file.name+'（'+Math.max(1,Math.round(file.size/1024))+' KB）'
  onboardingState.zipChecking=true;report(label+'\n検査中… index.html・参照ファイル・パスを確認しています。')
  try{
   const base64=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.onerror=()=>reject(new Error('ZIPを読み取れませんでした。'));reader.readAsDataURL(file)})
   const validator=await import('/ailp-management/public/upload-check.js')
   const files=validator.checkZip(base64)
   if(onboardingState.zipCheckTicket!==ticket)return
   onboardingState.zipFile=file;report(label+'\n検査OK：'+Object.keys(files).length+'ファイル。index.htmlと参照ファイルを確認しました。登録できます。')
  }catch(error){if(onboardingState.zipCheckTicket===ticket)report(label+'\n検査エラー：'+(error.message||'ZIPを確認してください。'),true)}
  finally{if(onboardingState.zipCheckTicket===ticket)onboardingState.zipChecking=false}
 }

 zone.onclick=e=>{if(!onboardingState.busy&&e.target!==input)input.click()}
 zone.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!onboardingState.busy)input.click()}}
 input.onchange=()=>select(Array.from(input.files))
 zone.ondragover=e=>{e.preventDefault();if(!onboardingState.busy){zone.style.background='#dfebff';e.dataTransfer.dropEffect='copy'}}
 zone.ondragleave=()=>{zone.style.background='#f4f8ff'}
 zone.ondrop=e=>{e.preventDefault();zone.style.background='#f4f8ff';select(Array.from(e.dataTransfer.files))}
}

if(new URLSearchParams(location.search).get('measurement_setup')==='1'||sessionStorage.getItem('ailp-google-return')==='1'){sessionStorage.removeItem('ailp-google-return');history.replaceState(null,'',location.pathname+'#google-setup');page='google-setup';renderWithDetailMenu()}

function mcpConnectionsView(){
 setTimeout(async()=>{const root=document.querySelector('#mcp-connections-root');if(!root)return;try{const mod=await import('/ailp-management/public/mcp.js');await mod.mount(root,{supabase:currentAuth().supabase,isAdmin:currentAuth().isAdmin})}catch(error){root.textContent=error.message}},0)
 return '<div id="mcp-connections-root">AI接続を読み込んでいます…</div>'
}
function googleMcpConnectView(){
 setTimeout(async()=>{const root=document.querySelector('#google-mcp-root');if(!root)return;try{const mod=await import('/ailp-management/public/google-mcp.js');await mod.mount(root,{supabase:currentAuth().supabase})}catch(error){root.textContent=error.message}},0)
 return '<div id="google-mcp-root">Google認証を確認しています…</div>'
}
if(sessionStorage.getItem('ailp-mcp-request')){history.replaceState(null,'',location.pathname+'#mcp-connections');page='mcp-connections';renderWithDetailMenu()}
const mcpTargetLp=new URLSearchParams(location.search).get('mcp_lp')
if(mcpTargetLp){
 const targetPage=location.hash.slice(1)
 loadDashboardData().then(()=>{const row=currentDashboardRows().find(row=>row.lp_project_id===mcpTargetLp);if(!row){notice('このLPへのアクセス権がありません。');go('lps');return}setSelectedFromRow(row);if(targetPage==='google-setup')sessionStorage.setItem('ailp-google-lp',mcpTargetLp);history.replaceState(null,'',location.pathname+'#'+targetPage);go(['detail','proposals','execution','google-setup'].includes(targetPage)?targetPage:'detail')})
}
if(sessionStorage.getItem('ailp-google-mcp-request')){history.replaceState(null,'',location.pathname+'#google-mcp-connect');page='google-mcp-connect';renderWithDetailMenu()}
