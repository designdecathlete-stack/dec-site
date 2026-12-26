-- MCP commands use service-only RPCs; every call rechecks canonical user access.
create table public.mcp_lp_permissions (
 access_user_id uuid not null references public.access_users(id) on delete cascade,
 lp_id uuid not null references public.lp_projects(id) on delete cascade,
 permissions text[] not null default '{}', primary key(access_user_id,lp_id),
 check(permissions <@ array['edit','google','publish','settings'])
);
create table public.mcp_command_receipts (
 user_id uuid not null references auth.users(id) on delete cascade, operation_id uuid not null,
 action text not null, args jsonb not null, result jsonb not null, created_at timestamptz not null default now(),
 primary key(user_id,operation_id)
);
create table public.mcp_confirmations (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 action text not null, args jsonb not null, summary text not null,
 expires_at timestamptz not null default now()+interval '10 minutes', used_at timestamptz
);
create table public.mcp_google_requests (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 lp_id uuid not null references public.lp_projects(id) on delete cascade,
 expires_at timestamptz not null default now()+interval '10 minutes', used_at timestamptz
);
create table public.mcp_google_connections (
 user_id uuid primary key references auth.users(id) on delete cascade,
 encrypted_token text not null, expires_at timestamptz not null, scopes text[] not null,
 updated_at timestamptz not null default now()
);
create table public.mcp_google_plans (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 lp_id uuid not null references public.lp_projects(id) on delete cascade, job_id uuid references public.lp_jobs(id),
 plan jsonb not null, status text not null default 'prepared' check(status in ('prepared','published')),
 created_at timestamptz not null default now(), published_at timestamptz
);
create table public.mcp_lp_counters (client_id uuid primary key references public.clients(id) on delete cascade,last_number integer not null);
do $$ declare t text;begin foreach t in array array['mcp_lp_permissions','mcp_command_receipts','mcp_confirmations','mcp_google_requests','mcp_google_connections','mcp_google_plans','mcp_lp_counters'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant all on public.%I to service_role',t);
end loop;end $$;

create function public.mcp_has_permission(p_user uuid,p_lp uuid,p_permission text) returns boolean
language sql stable security invoker set search_path=public as $$
 select exists(select 1 from auth.users u join access_users a on a.email=lower(u.email)
 where u.id=p_user and a.is_active and (a.role='admin' or exists(
 select 1 from access_user_lp_projects m join mcp_lp_permissions p on p.access_user_id=m.access_user_id and p.lp_id=m.lp_project_id
 where m.access_user_id=a.id and m.lp_project_id=p_lp and p_permission=any(p.permissions))))
$$;

create function public.mcp_command(p_user uuid,p_key uuid,p_action text,p_args jsonb) returns jsonb
language plpgsql security invoker set search_path=public as $$
declare a access_users%rowtype; op mcp_command_receipts%rowtype; c clients%rowtype; lp lp_projects%rowtype;
 j lp_jobs%rowtype; cf mcp_confirmations%rowtype; target access_users%rowtype;
 result jsonb; action text:=p_action; args jsonb:=p_args; n integer; folder text; uid uuid; jid uuid; item jsonb; perm text;
begin
 select au.* into a from auth.users u join access_users au on au.email=lower(u.email) where u.id=p_user and au.is_active;
 if not found then raise exception 'access_denied';end if;
 perform pg_advisory_xact_lock(hashtextextended(p_user::text||p_key::text,0));
 select * into op from mcp_command_receipts where user_id=p_user and operation_id=p_key;
 if found then
  if op.action<>p_action or op.args<>p_args then raise exception 'operation_key_reused';end if;
  return op.result||jsonb_build_object('reused',true);
 end if;
 if action='confirm' then
  select * into cf from mcp_confirmations where id=(args->>'confirmation_id')::uuid and user_id=p_user for update;
  if not found or cf.used_at is not null or cf.expires_at<=now() then raise exception 'confirmation_expired';end if;
  action:=cf.action;args:=cf.args;
 elsif action in ('access_set','publish','google_publish','archive_lp') then raise exception 'confirmation_required';
 end if;
 if action in ('client_create','client_update','lp_create','access_set') and a.role<>'admin' then raise exception 'admin_required';end if;
 if action='client_create' then
  if length(trim(args->>'name')) not between 1 and 200 or (args->>'slug') !~ '^[a-z][a-z0-9-]{1,49}$' then raise exception 'invalid_client';end if;
  insert into clients(name,slug,notes) values(trim(args->>'name'),args->>'slug',coalesce(args->>'notes','')) returning * into c;
  result:=jsonb_build_object('client_id',c.id,'name',c.name,'slug',c.slug);
 elsif action='client_update' then
  update clients set name=args->>'name',notes=args->>'notes' where id=(args->>'client_id')::uuid and updated_at=(args->>'expected_updated_at')::timestamptz returning * into c;
  if not found then raise exception 'client_changed_or_unavailable';end if;
  result:=jsonb_build_object('client_id',c.id,'updated_at',c.updated_at);
 elsif action='lp_create' then
  select * into c from clients where id=(args->>'client_id')::uuid for update;
  if not found then raise exception 'client_unavailable';end if;
  if args->>'source' not in ('sample','copy','zip') then raise exception 'invalid_source';end if;
  if args->>'source'='copy' and not exists(select 1 from lp_projects where id=(args->>'source_lp_id')::uuid and client_id=c.id and status='active') then raise exception 'invalid_copy_source';end if;
  insert into mcp_lp_counters(client_id,last_number) select c.id,coalesce(max(coalesce(lp_number,case when slug~'^lp[0-9]+$' then substring(slug from 3)::int end)),0) from lp_projects where client_id=c.id on conflict do nothing;
  update mcp_lp_counters set last_number=greatest(last_number,(select coalesce(max(lp_number),0) from lp_projects where client_id=c.id))+1 where client_id=c.id returning last_number into n;
  folder:=c.slug||'/lp'||n;
  insert into lp_projects(client_id,name,slug,folder_path,public_url,ga4_page_path,status,lp_number,is_primary,creation_method,parent_lp_project_id)
  values(c.id,coalesce(nullif(args->>'name',''),c.name||' LP'||n),'lp'||n,folder,'https://dec-site.netlify.app/'||folder||'/','/'||folder||'/','active',n,n=1,case when args->>'source'='copy' then 'copy_current_lp' when args->>'source'='zip' then 'import' else 'template' end,(args->>'source_lp_id')::uuid) returning * into lp;
  insert into lp_analytics_settings(lp_project_id,ga4_page_path,is_active) values(lp.id,'/'||folder||'/',false);
  insert into lp_jobs(lp_project_id,requested_by,job_type,status,payload) values(lp.id,p_user,'apply_to_draft','queued',jsonb_build_object('onboarding',true,'source','mcp','upload_input',jsonb_build_object('source',args->>'source','name',lp.name,'zip',args->>'zip','source_lp_id',args->>'source_lp_id'))) returning * into j;
  result:=jsonb_build_object('client_id',c.id,'lp_id',lp.id,'folder_path',folder,'public_url',lp.public_url,'job_id',j.id,'status',j.status);
 elsif action='access_set' then
  select * into target from access_users where email=lower(args->>'email') for update;
  if found and (target.is_protected or target.id=a.id) then raise exception 'protected_account';end if;
  if target.updated_at is distinct from (args->>'expected_updated_at')::timestamptz then raise exception 'account_changed';end if;
  if args->>'role' not in ('admin','lp_dashboard') then raise exception 'invalid_role';end if;
  for item in select * from jsonb_array_elements(args->'lps') loop
   if not exists(select 1 from lp_projects where id=(item->>'lp_id')::uuid and status='active') then raise exception 'lp_unavailable';end if;
  end loop;
  insert into access_users(email,full_name,role,is_active) values(lower(args->>'email'),args->>'full_name',(args->>'role')::public.app_role,coalesce((args->>'is_active')::boolean,true))
  on conflict(email) do update set full_name=excluded.full_name,role=excluded.role,is_active=excluded.is_active returning id into uid;
  delete from mcp_lp_permissions where access_user_id=uid;
  delete from access_user_lp_projects where access_user_id=uid;
  for item in select * from jsonb_array_elements(args->'lps') loop
   insert into access_user_lp_projects(access_user_id,lp_project_id) values(uid,(item->>'lp_id')::uuid);
   insert into mcp_lp_permissions(access_user_id,lp_id,permissions) values(uid,(item->>'lp_id')::uuid,array(select jsonb_array_elements_text(item->'permissions')));
  end loop;
  result:=jsonb_build_object('access_user_id',uid,'email',lower(args->>'email'),'role',args->>'role');
 else
  select * into lp from lp_projects where id=(args->>'lp_id')::uuid and status='active' for update;
  if not found then raise exception 'lp_unavailable';end if;
  perm:=case when action in ('publish','archive_lp') then 'publish' when action like 'google_%' or action='enqueue' and args->'payload'->>'mcp_google_install'='true' then 'google' when action in ('measurement_set','lp_update') then 'settings' else 'edit' end;
  if not mcp_has_permission(p_user,lp.id,perm) then raise exception 'access_denied';end if;
  if action='measurement_set' then
   insert into lp_analytics_settings(lp_project_id,ga4_property_id,ga4_measurement_id,gtm_container_id,ga4_page_path,is_active,event_mappings)
   values(lp.id,args->>'ga4_property_id',args->>'ga4_measurement_id',args->>'gtm_container_id','/'||lp.folder_path||'/',coalesce((args->>'is_active')::boolean,false),args->'event_mappings')
   on conflict(lp_project_id) do update set ga4_property_id=excluded.ga4_property_id,ga4_measurement_id=excluded.ga4_measurement_id,gtm_container_id=excluded.gtm_container_id,ga4_page_path=excluded.ga4_page_path,is_active=excluded.is_active,event_mappings=excluded.event_mappings;
   result:=jsonb_build_object('lp_id',lp.id,'saved',true,'measurement_verified',false);
  elsif action='lp_update' then
   update lp_projects set name=args->>'name' where id=lp.id and updated_at=(args->>'expected_updated_at')::timestamptz;
   if not found then raise exception 'lp_changed';end if;result:=jsonb_build_object('lp_id',lp.id,'saved',true);
  elsif action='archive_lp' then
   if exists(select 1 from lp_jobs where lp_project_id=lp.id and status in ('queued','running')) then raise exception 'lp_busy';end if;
   update lp_projects set status='archived' where id=lp.id;result:=jsonb_build_object('lp_id',lp.id,'status','archived','files_deleted',false);
  elsif action in ('enqueue','google_create','google_prepare','google_publish','publish') then
   if exists(select 1 from lp_jobs where lp_project_id=lp.id and status in ('queued','running')) then raise exception 'lp_busy';end if;
   if action='publish' then
    if not exists(select 1 from lp_jobs where id=(args->>'draft_job_id')::uuid and lp_project_id=lp.id and status='succeeded' and job_type='apply_to_draft' and commit_sha=args->>'commit_sha') then raise exception 'draft_changed';end if;
    if exists(select 1 from lp_jobs newer join lp_job_artifacts ar on ar.job_id=newer.id and ar.artifact_type='draft_lp_update' where newer.lp_project_id=lp.id and newer.job_type='apply_to_draft' and newer.created_at>(select created_at from lp_jobs where id=(args->>'draft_job_id')::uuid)) then raise exception 'newer_draft_exists';end if;
    update lp_job_artifacts set metadata=coalesce(metadata,'{}')||jsonb_build_object('approved_for_production',true,'approved_by',p_user,'approved_at',now()) where job_id=(args->>'draft_job_id')::uuid and lp_project_id=lp.id;
    update git_versions set change_summary='[承認済みdraft] '||coalesce(change_summary,'') where lp_project_id=lp.id and commit_sha=args->>'commit_sha' and change_summary not like '[承認済みdraft]%';
    insert into lp_jobs(lp_project_id,requested_by,job_type,status,payload) values(lp.id,p_user,'publish_version','queued',jsonb_build_object('draft_job_id',args->>'draft_job_id','commit_sha',args->>'commit_sha','source','mcp-confirmed')) returning * into j;
   else
    if action='enqueue' then
     if args->>'job_type' not in ('propose_improvements','apply_to_draft') then raise exception 'invalid_job';end if;
     insert into lp_jobs(lp_project_id,requested_by,job_type,status,payload) values(lp.id,p_user,args->>'job_type','queued',args->'payload') returning * into j;
    else
     if not exists(select 1 from mcp_google_connections where user_id=p_user and expires_at>now()+interval '5 minutes') then raise exception 'google_reauthorization_required';end if;
     if action='google_publish' and not exists(select 1 from mcp_google_plans where id=(args->>'plan_id')::uuid and user_id=p_user and lp_id=lp.id and status='prepared') then raise exception 'plan_unavailable';end if;
     insert into lp_jobs(lp_project_id,requested_by,job_type,status,payload) values(lp.id,p_user,'apply_to_draft','queued',jsonb_build_object('mcp_google_action',action,'mcp_user_id',p_user,'args',args)) returning * into j;
    end if;
   end if;
   result:=jsonb_build_object('lp_id',lp.id,'job_id',j.id,'status',j.status);
  else raise exception 'unsupported_command';end if;
 end if;
 if j.id is not null then
  update lp_jobs set payload=payload||jsonb_build_object('mcp_actor_id',p_user,'mcp_permission',case when action='lp_create' then 'create' when action='publish' then 'publish' when action like 'google_%' or action='enqueue' and args->'payload'->>'mcp_google_install'='true' then 'google' else 'edit' end) where id=j.id;
 end if;
 if cf.id is not null then update mcp_confirmations set used_at=now() where id=cf.id;end if;
 insert into mcp_command_receipts(user_id,operation_id,action,args,result) values(p_user,p_key,p_action,p_args,result);
 return result;
end $$;
revoke all on function public.mcp_has_permission(uuid,uuid,text),public.mcp_command(uuid,uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.mcp_has_permission(uuid,uuid,text),public.mcp_command(uuid,uuid,text,jsonb) to service_role;

-- Retain the original analysis format/idempotency while allowing explicit delegated editing.
do $$ declare definition text;begin
 select pg_get_functiondef('public.mcp_save_analysis(uuid,uuid,uuid,text,jsonb,text)'::regprocedure) into definition;
 definition:=replace(definition,'au.role=''admin''','(au.role=''admin'' or public.mcp_has_permission(p_user,p_lp,''edit''))');
 execute definition;
end $$;
