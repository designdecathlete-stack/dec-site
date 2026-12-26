-- client_id identifies the OAuth application. target_client_id limits business data.
alter table public.mcp_grants add column target_client_id uuid references public.clients(id) on delete cascade;
create function public.mcp_complete_scoped_consent(p_request uuid,p_user uuid,p_scopes text[],p_code_hash text,p_target uuid)
returns jsonb language plpgsql security invoker set search_path=public as $$
declare r public.mcp_requests%rowtype; g uuid;
begin
 select * into r from public.mcp_requests where id=p_request for update;
 if not found or r.decided_at is not null or r.expires_at<=now() or not p_scopes<@r.scopes or not 'ailp:read'=any(p_scopes) then return jsonb_build_object('error','invalid_request');end if;
 update public.mcp_requests set decided_at=now() where id=r.id;
 insert into public.mcp_grants(client_id,user_id,scopes,target_client_id) values(r.client_id,p_user,p_scopes,p_target) returning id into g;
 insert into public.mcp_codes(hash,request_id,grant_id) values(p_code_hash,r.id,g);
 return jsonb_build_object('grant_id',g,'redirect_uri',r.redirect_uri,'state',r.state);
end $$;
revoke all on function public.mcp_complete_scoped_consent(uuid,uuid,text[],text,uuid) from public,anon,authenticated;
grant execute on function public.mcp_complete_scoped_consent(uuid,uuid,text[],text,uuid) to service_role;
