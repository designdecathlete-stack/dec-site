import {cp,mkdir,writeFile} from 'node:fs/promises'
import {join,dirname} from 'node:path'
import {assertInside,ensureLpWorkspace} from '../guards/path-guard.js'
import {prepareRepo,pushBranch,publishPreviewFolderToMain,commitManagedPreview} from './git.js'
import {writeJobStep} from '../logging/job-log.js'
export function validateDraftFiles(files){
 const rows=Object.entries(files||{})
 if(!rows.length||rows.length>50)throw new Error('Provide 1-50 draft text files')
 let bytes=0
 for(const [name,value]of rows){if(!/^(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]+\.(?:html|css|js|json|svg)$/.test(name)||typeof value!=='string')throw new Error('Only relative HTML/CSS/JS/JSON/SVG file paths are accepted');bytes+=Buffer.byteLength(value);if(bytes>2*1024*1024)throw new Error('Draft text exceeds 2 MB')}
 return rows
}
export async function runMcpContent({config,supabase,job}){
 if(config.dryRun)throw new Error('DRY_RUN: draft was not written')
 const checked=async q=>{const r=await q;if(r.error)throw new Error('Draft database operation failed');return r.data}
 const rows=validateDraftFiles(job.payload.mcp_files)
 const lp=await checked(supabase.from('lp_projects').select('folder_path').eq('id',job.lp_project_id).eq('status','active').single())
 let source=lp.folder_path
 if(job.payload.base_job_id){
  const base=await checked(supabase.from('lp_jobs').select('status,commit_sha').eq('id',job.payload.base_job_id).eq('lp_project_id',job.lp_project_id).single())
  if(base.status!=='succeeded'||base.commit_sha!==job.payload.base_commit_sha)throw new Error('Base draft changed')
  const ar=await checked(supabase.from('lp_job_artifacts').select('file_path').eq('job_id',job.payload.base_job_id).eq('lp_project_id',job.lp_project_id).eq('artifact_type','draft_lp_update').single());source=ar.file_path
 }else{
  const versions=await checked(supabase.from('git_versions').select('commit_sha').eq('lp_project_id',job.lp_project_id).eq('is_production',true).order('created_at',{ascending:false}).limit(1))
  if(versions[0]?.commit_sha!==job.payload.base_commit_sha)throw new Error('Production version changed before draft generation')
 }
 if(!/^[a-z][a-z0-9-]+\/lp[1-9][0-9]*$/.test(lp.folder_path)||source!==lp.folder_path&&(!source.startsWith('ailp-previews/'+lp.folder_path+'/')||!/^[-a-zA-Z0-9_/]+$/.test(source)))throw new Error('Draft source path is invalid')
 const workspace=await ensureLpWorkspace(config.workspaceRoot,job.lp_project_id),slug='mcp-'+job.id.slice(0,8),branchName='ailp/'+lp.folder_path+'/'+slug,previewPath='ailp-previews/'+lp.folder_path+'/'+slug
 await writeJobStep(supabase,job.id,'mcp_content_prepare',{summary:'会話で作成した修正を既存版からプレビューへ反映中',status:'running'})
 await prepareRepo({config,workspace,branchName})
 const target=assertInside(workspace.repo,join(workspace.repo,previewPath));await mkdir(target,{recursive:true});await cp(assertInside(workspace.repo,join(workspace.repo,source)),target,{recursive:true})
 for(const [name,value]of rows){const path=assertInside(target,join(target,name));await mkdir(dirname(path),{recursive:true});await writeFile(path,value,'utf8')}
 const draft=await commitManagedPreview({config,workspace,previewPath,branchName,folderPath:lp.folder_path})
 await pushBranch({config,workspace,branchName});await publishPreviewFolderToMain({config,branchName,previewPath})
 await checked(supabase.from('lp_job_artifacts').insert({job_id:job.id,lp_project_id:job.lp_project_id,artifact_type:'draft_lp_update',file_path:previewPath,git_branch:branchName,commit_sha:draft.commitSha,preview_url:draft.previewUrl,metadata:{source:'mcp-client-files',base_job_id:job.payload.base_job_id||null,instruction:job.payload.instruction,applied_edits:rows.map(([path])=>({target_area:path,title:'会話で指定した修正を反映'}))}}))
 await checked(supabase.from('git_versions').insert({lp_project_id:job.lp_project_id,version_label:slug,branch:branchName,commit_sha:draft.commitSha,folder_path:previewPath,change_summary:'MCP修正：'+job.payload.instruction.slice(0,500),is_production:false}))
 await checked(supabase.from('lp_jobs').update({preview_url:draft.previewUrl,git_branch:branchName,commit_sha:draft.commitSha,result_summary:'MCPから修正したプレビューを保存しました。本番は未変更です。'}).eq('id',job.id))
 await writeJobStep(supabase,job.id,'mcp_content_ready',{summary:'修正版プレビューを保存しました。Netlify反映後に確認できます。',status:'succeeded'})
}
