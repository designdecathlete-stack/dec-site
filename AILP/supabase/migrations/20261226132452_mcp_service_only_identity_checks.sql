-- service_role cannot read auth.users directly. Keep identity checks in narrow,
-- fixed-search-path owner functions, executable ONLY by the backend service.
alter function public.mcp_has_permission(uuid,uuid,text) security definer;
alter function public.mcp_command(uuid,uuid,text,jsonb) security definer;
alter function public.mcp_enqueue_job(uuid,uuid,uuid,text,jsonb) security definer;
alter function public.mcp_save_analysis(uuid,uuid,uuid,text,jsonb,text) security definer;
revoke all on function public.mcp_has_permission(uuid,uuid,text),public.mcp_command(uuid,uuid,text,jsonb),public.mcp_enqueue_job(uuid,uuid,uuid,text,jsonb),public.mcp_save_analysis(uuid,uuid,uuid,text,jsonb,text) from public,anon,authenticated;
grant execute on function public.mcp_has_permission(uuid,uuid,text),public.mcp_command(uuid,uuid,text,jsonb),public.mcp_enqueue_job(uuid,uuid,uuid,text,jsonb),public.mcp_save_analysis(uuid,uuid,uuid,text,jsonb,text) to service_role;
