import {ensureLpWorkspace} from '../guards/path-guard.js'
import {writeJobStep} from '../logging/job-log.js'
import {prepareRepo,createGtmPreview,pushBranch,publishPreviewFolderToMain} from './git.js'
export async function runGtmInstall({config,supabase,job}){
 if(config.dryRun)throw new Error('DRY_RUNが有効なためGTM設置は実行しません。')
 const checked=async q=>{const r=await q;if(r.error)throw r.error;return r.data}
 const step=(name,summary)=>writeJobStep(supabase,job.id,name,{summary,status:'running'})
 const lp=await checked(supabase.from('lp_projects').select('folder_path').eq('id',job.lp_project_id).single())
 const artifacts=await checked(supabase.from('lp_job_artifacts').select('*').eq('lp_project_id',job.lp_project_id).eq('artifact_type','draft_lp_update').order('created_at',{ascending:false}).limit(10))
 let sourcePath=lp.folder_path
 for(const a of artifacts){const j=await checked(supabase.from('lp_jobs').select('status').eq('id',a.job_id).single());if(j.status==='succeeded'){sourcePath=a.file_path;break}}
 const workspace=await ensureLpWorkspace(config.workspaceRoot,job.lp_project_id),branchName=`ailp/${lp.folder_path}/gtm-${job.id.slice(0,8)}`
 await step('gtm_prepare','GTM設置用のLPプレビューを準備中');await prepareRepo({config,workspace,branchName})
 const draft=await createGtmPreview({config,workspace,folderPath:lp.folder_path,sourcePath,containerId:job.payload.gtm_install,branchName,versionSlug:'gtm-'+job.id.slice(0,8)})
 await step('gtm_preview','GTM設置プレビューをGitに保存中');await pushBranch({config,workspace,branchName});await publishPreviewFolderToMain({config,branchName,previewPath:draft.previewPath})
 await checked(supabase.from('lp_job_artifacts').insert({job_id:job.id,lp_project_id:job.lp_project_id,artifact_type:'draft_lp_update',file_path:draft.previewPath,git_branch:branchName,commit_sha:draft.commitSha,preview_url:draft.previewUrl,metadata:{gtm_container_id:job.payload.gtm_install,applied_edits:[{target_area:'measurement',title:'GTMコード設置'}]}}))
 await checked(supabase.from('git_versions').insert({lp_project_id:job.lp_project_id,version_label:'gtm-'+job.id.slice(0,8),branch:branchName,commit_sha:draft.commitSha,folder_path:draft.previewPath,change_summary:'GTMコードをLPに設置（未公開）',is_production:false}))
 await checked(supabase.from('lp_jobs').update({preview_url:draft.previewUrl,git_branch:branchName,commit_sha:draft.commitSha,result_summary:'GTM設置プレビューを保存しました。LP公開は修正実行から行ってください。'}).eq('id',job.id))
 await writeJobStep(supabase,job.id,'gtm_ready',{summary:'GTM設置プレビュー完成（Netlify反映まで少し時間がかかります）'})
}
