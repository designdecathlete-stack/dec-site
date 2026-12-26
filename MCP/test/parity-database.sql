-- All assertions roll back: workers cannot see any queued test job.
begin;
select set_config('ailp_test.admin_id',(select usr.id::text from auth.users usr join public.access_users a on a.email=lower(usr.email) where a.role='admin' and a.is_active limit 1),true);
select set_config('ailp_test.member_id',gen_random_uuid()::text,true);
insert into auth.users(id,email,raw_app_meta_data,raw_user_meta_data) values(current_setting('ailp_test.member_id')::uuid,'mcp-rollback-'||current_setting('ailp_test.member_id')||'@example.invalid','{"provider":"email","providers":["email"]}','{}');
set local role service_role;
do $$
declare u uuid; c uuid; lp1 uuid; lp2 uuid; result jsonb; replay jsonb; key uuid:=gen_random_uuid(); args jsonb; cf uuid; j uuid; archive uuid;
begin
 u:=current_setting('ailp_test.admin_id')::uuid;
 if u is null then raise exception 'Test admin missing';end if;
 args:=jsonb_build_object('name','MCP transaction test','slug','mcp-'||gen_random_uuid());
 result:=mcp_command(u,key,'client_create',args);c:=(result->>'client_id')::uuid;
 replay:=mcp_command(u,key,'client_create',args);
 if replay->>'client_id'<>c::text or not (replay->>'reused')::boolean then raise exception 'Client retry failed';end if;
 begin perform mcp_command(u,key,'client_create',args||'{"name":"changed"}');raise exception 'Key reuse accepted';exception when others then if sqlerrm<>'operation_key_reused' then raise;end if;end;
 result:=mcp_command(u,gen_random_uuid(),'lp_create',jsonb_build_object('client_id',c,'source','sample'));lp1:=(result->>'lp_id')::uuid;
 if result->>'folder_path' not like '%/lp1' then raise exception 'LP1 allocation failed';end if;
 result:=mcp_command(u,gen_random_uuid(),'lp_create',jsonb_build_object('client_id',c,'source','sample'));lp2:=(result->>'lp_id')::uuid;
 if result->>'folder_path' not like '%/lp2' then raise exception 'LP2 allocation failed';end if;
 update lp_jobs set status='failed' where lp_project_id in(lp1,lp2);
 insert into mcp_confirmations(user_id,action,args,summary) values(u,'archive_lp',jsonb_build_object('lp_id',lp2),'test archive') returning id into cf;
 result:=mcp_command(u,gen_random_uuid(),'confirm',jsonb_build_object('confirmation_id',cf));
 if result->>'status'<>'archived' then raise exception 'Archive failed';end if;
 begin perform mcp_command(u,gen_random_uuid(),'confirm',jsonb_build_object('confirmation_id',cf));raise exception 'Confirmation reused';exception when others then if sqlerrm<>'confirmation_expired' then raise;end if;end;
 result:=mcp_command(u,gen_random_uuid(),'lp_create',jsonb_build_object('client_id',c,'source','sample'));
 if result->>'folder_path' not like '%/lp3' then raise exception 'Archived number reused';end if;
 if mcp_has_permission(gen_random_uuid(),lp1,'edit') then raise exception 'Unknown user got permission';end if;
 begin perform mcp_command(u,gen_random_uuid(),'publish',jsonb_build_object('lp_id',lp1));raise exception 'Publish confirmation bypass';exception when others then if sqlerrm<>'confirmation_required' then raise;end if;end;
 -- Confirmed publication pins the exact reviewed job/commit and keeps history.
 insert into lp_jobs(lp_project_id,requested_by,job_type,status,payload,commit_sha,preview_url) values(lp1,u,'apply_to_draft','succeeded','{}',repeat('a',40),'https://example.invalid/preview') returning id into j;
 insert into git_versions(lp_project_id,version_label,branch,commit_sha,folder_path,change_summary,is_production) values(lp1,'test','test',repeat('a',40),'ailp-previews/test/lp1/test','test draft',false);
 insert into mcp_confirmations(user_id,action,args,summary) values(u,'publish',jsonb_build_object('lp_id',lp1,'draft_job_id',j,'commit_sha',repeat('a',40)),'test exact publish') returning id into cf;
 result:=mcp_command(u,gen_random_uuid(),'confirm',jsonb_build_object('confirmation_id',cf));
 if not exists(select 1 from lp_jobs where id=(result->>'job_id')::uuid and payload->>'draft_job_id'=j::text and payload->>'commit_sha'=repeat('a',40) and payload->>'mcp_permission'='publish') then raise exception 'Publish job is not pinned';end if;
 if has_table_privilege('authenticated','public.mcp_google_connections','select') or has_function_privilege('authenticated','public.mcp_command(uuid,uuid,text,jsonb)','execute') then raise exception 'Service boundary failed';end if;
 -- Positive delegation test uses a new auth fixture, rolled back with everything else.
 args:=jsonb_build_object('email','mcp-rollback-'||current_setting('ailp_test.member_id')||'@example.invalid','full_name','Rollback delegation','role','lp_dashboard','is_active',true,'expected_updated_at',null,'lps',jsonb_build_array(jsonb_build_object('lp_id',lp1,'permissions',jsonb_build_array('edit','google'))));
 insert into mcp_confirmations(user_id,action,args,summary) values(u,'access_set',args,'test delegated access') returning id into cf;
 perform mcp_command(u,gen_random_uuid(),'confirm',jsonb_build_object('confirmation_id',cf));
 if not mcp_has_permission(current_setting('ailp_test.member_id')::uuid,lp1,'edit') or mcp_has_permission(current_setting('ailp_test.member_id')::uuid,lp2,'edit') or mcp_has_permission(current_setting('ailp_test.member_id')::uuid,lp1,'publish') then raise exception 'Delegation boundary failed';end if;
 result:=mcp_save_analysis(current_setting('ailp_test.member_id')::uuid,gen_random_uuid(),lp1,'Rollback delegated analysis','[{"title":"test"}]','test');
 if result ? 'error' then raise exception 'Delegated proposal save failed';end if;
 delete from access_user_lp_projects where lp_project_id=lp1 and access_user_id=(select id from access_users where email=args->>'email');
 if mcp_has_permission(current_setting('ailp_test.member_id')::uuid,lp1,'edit') then raise exception 'Membership revocation failed';end if;
end $$;
rollback;
