import {checkZip} from '../api/lp-upload.js'
import {cp,mkdir,readFile,writeFile,rm} from 'node:fs/promises'
import {join,dirname} from 'node:path'
import {ensureLpWorkspace} from '../guards/path-guard.js'
import {writeJobStep} from '../logging/job-log.js'
import {prepareRepo,createPreviewFolder,pushBranch,publishPreviewFolderToMain} from './git.js'
export async function runOnboarding({config,supabase,job}){
 const step=async(name,summary,status='running')=>writeJobStep(supabase,job.id,name,{summary,status})
 const checked=async q=>{const r=await q;if(r.error)throw r.error;return r.data}
 await step('upload_check','ZIP・LPファイルを検査中')
 const input=job.payload.upload_input || JSON.parse(await readFile(join(config.workspaceRoot,'onboarding',job.id+'.json'),'utf8'))
 const lp=await checked(supabase.from('lp_projects').select('folder_path,client_id').eq('id',job.lp_project_id).single())
 if(!/^[a-z][a-z0-9-]+\/lp[1-9][0-9]*$/.test(lp.folder_path))throw new Error('Invalid onboarding folder')
 const workspace=await ensureLpWorkspace(config.workspaceRoot,job.lp_project_id)
 const branchName=`ailp/${lp.folder_path}/initial-${job.id.slice(0,8)}`
 await prepareRepo({config,workspace,branchName})
 const target=join(workspace.repo,lp.folder_path)
 await mkdir(dirname(target),{recursive:true});await mkdir(target)
 const safe=String(input.name).replace(/[&<>"']/g,'')
 const files=input.source==='zip'?checkZip(input.zip):{'index.html':Buffer.from(`<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${safe}</title><style>body{font:18px sans-serif;color:#18324a;background:#f4f7fa}main{max-width:900px;margin:auto;padding:60px 24px}section{background:white;padding:32px;margin:24px 0;border-radius:16px}h1{font-size:48px}</style><main><p>サービス紹介</p><h1>${safe}</h1><section><h2>あなたに合ったサービスを</h2><p>サービスの特徴・対象者・提供内容を入力してください。</p></section><section><h2>料金・ご利用の流れ</h2><p>公開前に料金・連絡先・予約リンクを設定してください。</p></section></main></html>`)}
 try{
  if(input.source==='copy'){
   const source=await checked(supabase.from('lp_projects').select('folder_path').eq('id',input.source_lp_id).eq('client_id',lp.client_id).eq('status','active').single())
   if(!/^[a-z][a-z0-9-]+\/lp[1-9][0-9]*$/.test(source.folder_path))throw new Error('Invalid copy source')
   const artifacts=await checked(supabase.from('lp_job_artifacts').select('file_path').eq('lp_project_id',input.source_lp_id).eq('artifact_type','draft_lp_update').order('created_at',{ascending:false}).limit(1))
   const path=artifacts[0]?.file_path||source.folder_path
   if(path.includes('..')||!new RegExp('^(ailp-previews/)?'+source.folder_path.replaceAll('/','\\/')+'(/[-a-zA-Z0-9_]+)?$').test(path))throw new Error('Invalid copy artifact')
   await cp(join(workspace.repo,path),target,{recursive:true})
  }else{
  for(const [name,data] of Object.entries(files)){const path=join(target,name);await mkdir(dirname(path),{recursive:true});await writeFile(path,data)}
  }
  await step('upload_git','Gitにプレビューを保存中。本番LPは未公開です。')
  const draft=await createPreviewFolder({config,workspace,folderPath:lp.folder_path,branchName,versionSlug:'initial-'+job.id.slice(0,8)})
  await pushBranch({config,workspace,branchName});await publishPreviewFolderToMain({config,branchName,previewPath:draft.previewPath})
  await checked(supabase.from('lp_job_artifacts').insert({job_id:job.id,lp_project_id:job.lp_project_id,artifact_type:'draft_lp_update',file_path:draft.previewPath,git_branch:branchName,commit_sha:draft.commitSha,preview_url:draft.previewUrl,metadata:{onboarding:true}}))
  await checked(supabase.from('git_versions').insert({lp_project_id:job.lp_project_id,version_label:'initial-'+job.id.slice(0,8),branch:branchName,commit_sha:draft.commitSha,folder_path:draft.previewPath,change_summary:'新規LPプレビュー',is_production:false}))
  await step('upload_deploy','Netlifyのプレビュー反映を待っています。')
  let ready=false
  for(let n=0;n<45;n++){try{const r=await fetch(draft.previewUrl,{signal:AbortSignal.timeout(5000)});if(r.ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,3000))}
  if(!ready)throw new Error('プレビューの反映が時間切れになりました。状態を確認してください。')
  await checked(supabase.from('lp_jobs').update({git_branch:branchName,commit_sha:draft.commitSha,preview_url:draft.previewUrl,result_summary:'プレビュー完成。確認後に本番へ反映してください。'}).eq('id',job.id))
  await step('upload_ready','プレビューの準備ができました。','succeeded')
 }finally{await rm(target,{recursive:true,force:true})}
}
