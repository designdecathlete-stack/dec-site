-- Dedicated opaque MCP tokens: no AILP/Supabase session token is given to an AI client.
create table public.mcp_clients (
 id uuid primary key default gen_random_uuid(), metadata jsonb not null,
 secret_hash text, created_at timestamptz not null default now()
);
create table public.mcp_requests (
 id uuid primary key default gen_random_uuid(), client_id uuid not null references public.mcp_clients(id) on delete cascade,
 redirect_uri text not null, challenge text not null, resource text not null, scopes text[] not null,
 state text, expires_at timestamptz not null default now()+interval '10 minutes', decided_at timestamptz
);
create table public.mcp_grants (
 id uuid primary key default gen_random_uuid(), client_id uuid not null references public.mcp_clients(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade, scopes text[] not null,
 created_at timestamptz not null default now(), expires_at timestamptz not null default now()+interval '30 days', revoked_at timestamptz
);
create table public.mcp_codes (
 hash text primary key, request_id uuid not null unique references public.mcp_requests(id) on delete cascade,
 grant_id uuid not null references public.mcp_grants(id) on delete cascade,
 expires_at timestamptz not null default now()+interval '2 minutes', used_at timestamptz
);
create table public.mcp_tokens (
 hash text primary key, grant_id uuid not null references public.mcp_grants(id) on delete cascade,
 kind text not null check(kind in ('access','refresh')), expires_at timestamptz not null, used_at timestamptz
);
create index mcp_tokens_grant on public.mcp_tokens(grant_id);
create index mcp_grants_user on public.mcp_grants(user_id);
create table public.mcp_audit (
 id bigint generated always as identity primary key, created_at timestamptz not null default now(),
 user_id uuid references auth.users(id) on delete set null, grant_id uuid references public.mcp_grants(id) on delete set null,
 tool text not null, lp_id uuid, job_id uuid, outcome text not null
);
create table public.mcp_rate_limits (key text primary key, bucket timestamptz not null, count integer not null);
alter table public.mcp_clients enable row level security;
alter table public.mcp_requests enable row level security;
alter table public.mcp_grants enable row level security;
alter table public.mcp_codes enable row level security;
alter table public.mcp_tokens enable row level security;
alter table public.mcp_audit enable row level security;
alter table public.mcp_rate_limits enable row level security;
revoke all on public.mcp_clients,public.mcp_requests,public.mcp_grants,public.mcp_codes,public.mcp_tokens,public.mcp_audit,public.mcp_rate_limits from anon,authenticated;
grant all on public.mcp_clients,public.mcp_requests,public.mcp_grants,public.mcp_codes,public.mcp_tokens,public.mcp_audit,public.mcp_rate_limits to service_role;
grant usage,select on sequence public.mcp_audit_id_seq to service_role;

create function public.mcp_complete_consent(p_request uuid,p_user uuid,p_scopes text[],p_code_hash text)
returns jsonb language plpgsql security invoker set search_path=public as $$
declare r public.mcp_requests%rowtype; g uuid;
begin
 select * into r from public.mcp_requests where id=p_request for update;
 if not found or r.decided_at is not null or r.expires_at<=now() or not p_scopes<@r.scopes or not 'ailp:read'=any(p_scopes) then return jsonb_build_object('error','invalid_request');end if;
 update public.mcp_requests set decided_at=now() where id=r.id;
 insert into public.mcp_grants(client_id,user_id,scopes) values(r.client_id,p_user,p_scopes) returning id into g;
 insert into public.mcp_codes(hash,request_id,grant_id) values(p_code_hash,r.id,g);
 return jsonb_build_object('grant_id',g,'redirect_uri',r.redirect_uri,'state',r.state);
end $$;

create function public.mcp_exchange_code(p_hash text,p_client uuid,p_redirect text,p_challenge text,p_resource text,p_access text,p_refresh text)
returns jsonb language plpgsql security invoker set search_path=public as $$
declare c public.mcp_codes%rowtype; r public.mcp_requests%rowtype; g public.mcp_grants%rowtype;
begin
 select * into c from public.mcp_codes where hash=p_hash for update;
 if not found or c.used_at is not null or c.expires_at<=now() then return jsonb_build_object('error','invalid_grant');end if;
 select * into r from public.mcp_requests where id=c.request_id;
 select * into g from public.mcp_grants where id=c.grant_id for update;
 if g.revoked_at is not null or g.expires_at<=now() or g.client_id<>p_client or r.redirect_uri<>p_redirect or r.challenge<>p_challenge or r.resource<>p_resource then return jsonb_build_object('error','invalid_grant');end if;
 update public.mcp_codes set used_at=now() where hash=p_hash;
 insert into public.mcp_tokens(hash,grant_id,kind,expires_at) values(p_access,g.id,'access',now()+interval '15 minutes'),(p_refresh,g.id,'refresh',g.expires_at);
 return jsonb_build_object('user_id',g.user_id,'scopes',g.scopes,'grant_id',g.id);
end $$;

create function public.mcp_rotate_refresh(p_hash text,p_client uuid,p_access text,p_refresh text)
returns jsonb language plpgsql security invoker set search_path=public as $$
declare t public.mcp_tokens%rowtype; g public.mcp_grants%rowtype;
begin
 select * into t from public.mcp_tokens where hash=p_hash and kind='refresh' for update;
 if not found or t.expires_at<=now() then return jsonb_build_object('error','invalid_grant');end if;
 select * into g from public.mcp_grants where id=t.grant_id for update;
 if g.client_id<>p_client then return jsonb_build_object('error','invalid_grant');end if;
 if t.used_at is not null then update public.mcp_grants set revoked_at=coalesce(revoked_at,now()) where id=g.id;return jsonb_build_object('error','invalid_grant');end if;
 if g.revoked_at is not null or g.expires_at<=now() then return jsonb_build_object('error','invalid_grant');end if;
 update public.mcp_tokens set used_at=now() where hash=p_hash;
 insert into public.mcp_tokens(hash,grant_id,kind,expires_at) values(p_access,g.id,'access',now()+interval '15 minutes'),(p_refresh,g.id,'refresh',g.expires_at);
 return jsonb_build_object('user_id',g.user_id,'scopes',g.scopes,'grant_id',g.id);
end $$;

create function public.mcp_rate_limit(p_key text,p_max integer) returns boolean
language plpgsql security invoker set search_path=public as $$
declare hits integer; b timestamptz:=date_trunc('hour',now());
begin
 insert into public.mcp_rate_limits(key,bucket,count) values(p_key,b,1)
 on conflict(key) do update set bucket=b,count=case when mcp_rate_limits.bucket=b then mcp_rate_limits.count+1 else 1 end returning count into hits;
 return hits<=p_max;
end $$;
revoke all on function public.mcp_complete_consent(uuid,uuid,text[],text),public.mcp_exchange_code(text,uuid,text,text,text,text,text),public.mcp_rotate_refresh(text,uuid,text,text),public.mcp_rate_limit(text,integer) from public,anon,authenticated;
grant execute on function public.mcp_complete_consent(uuid,uuid,text[],text),public.mcp_exchange_code(text,uuid,text,text,text,text,text),public.mcp_rotate_refresh(text,uuid,text,text),public.mcp_rate_limit(text,integer) to service_role;

create table public.mcp_operations (
 user_id uuid not null references auth.users(id) on delete cascade, request_key uuid not null,
 lp_id uuid not null references public.lp_projects(id), kind text not null,
 job_id uuid not null references public.lp_jobs(id), primary key(user_id,request_key)
);
alter table public.mcp_operations enable row level security;
revoke all on public.mcp_operations from anon,authenticated;
grant all on public.mcp_operations to service_role;
create function public.mcp_enqueue_job(p_user uuid,p_key uuid,p_lp uuid,p_kind text,p_payload jsonb)
returns jsonb language plpgsql security invoker set search_path=public as $$
declare op public.mcp_operations%rowtype; j public.lp_jobs%rowtype;
begin
 if not exists(select 1 from auth.users u join public.access_users a on a.email=lower(u.email) where u.id=p_user and a.is_active and a.role='admin') then return jsonb_build_object('error','access_denied');end if;
 if p_kind not in ('propose_improvements','apply_to_draft') then return jsonb_build_object('error','unsupported_job');end if;
 perform pg_advisory_xact_lock(hashtextextended(p_user::text||p_key::text,0));
 select * into op from public.mcp_operations where user_id=p_user and request_key=p_key;
 if found then
  select * into j from public.lp_jobs where id=op.job_id;
  if op.lp_id<>p_lp or op.kind<>p_kind or j.payload<>p_payload then return jsonb_build_object('error','operation_key_reused');end if;
  return jsonb_build_object('job_id',j.id,'status',j.status,'reused',true);
 end if;
 perform 1 from public.lp_projects where id=p_lp and status='active' for update;
 if not found then return jsonb_build_object('error','lp_unavailable');end if;
 select * into j from public.lp_jobs where lp_project_id=p_lp and status in ('queued','running') order by created_at desc limit 1;
 if found then return jsonb_build_object('error','lp_busy','job_id',j.id,'status',j.status);end if;
 insert into public.lp_jobs(lp_project_id,requested_by,job_type,payload,status) values(p_lp,p_user,p_kind,p_payload,'queued') returning * into j;
 insert into public.mcp_operations(user_id,request_key,lp_id,kind,job_id) values(p_user,p_key,p_lp,p_kind,j.id);
 return jsonb_build_object('job_id',j.id,'status',j.status,'reused',false);
end $$;
revoke all on function public.mcp_enqueue_job(uuid,uuid,uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.mcp_enqueue_job(uuid,uuid,uuid,text,jsonb) to service_role;

create function public.mcp_save_analysis(p_user uuid,p_id uuid,p_lp uuid,p_summary text,p_recommendations jsonb,p_model text)
returns jsonb language plpgsql security invoker set search_path=public as $$
declare a public.ai_analysis_results%rowtype; inserted_count integer;
begin
 if not exists(select 1 from auth.users u join public.access_users au on au.email=lower(u.email) where u.id=p_user and au.is_active and au.role='admin') then return jsonb_build_object('error','access_denied');end if;
 if not exists(select 1 from public.lp_projects where id=p_lp and status='active') then return jsonb_build_object('error','lp_unavailable');end if;
 if char_length(p_summary)>10000 or jsonb_typeof(p_recommendations)<>'array' or jsonb_array_length(p_recommendations) not between 1 and 20 then return jsonb_build_object('error','invalid_input');end if;
 insert into public.ai_analysis_results(id,lp_project_id,summary,recommendations,model,created_by,findings)
 values(p_id,p_lp,p_summary,p_recommendations,'mcp-client/'||left(p_model,80),p_user,'{"source":"mcp-client"}') on conflict(id) do nothing;
 get diagnostics inserted_count=row_count;
 select * into a from public.ai_analysis_results where id=p_id;
 if a.lp_project_id<>p_lp or a.created_by is distinct from p_user or a.summary<>p_summary or a.recommendations<>p_recommendations or a.model<>'mcp-client/'||left(p_model,80) then return jsonb_build_object('error','operation_key_reused');end if;
 return jsonb_build_object('analysis_id',a.id,'reused',inserted_count=0);
end $$;
revoke all on function public.mcp_save_analysis(uuid,uuid,uuid,text,jsonb,text) from public,anon,authenticated;
grant execute on function public.mcp_save_analysis(uuid,uuid,uuid,text,jsonb,text) to service_role;
