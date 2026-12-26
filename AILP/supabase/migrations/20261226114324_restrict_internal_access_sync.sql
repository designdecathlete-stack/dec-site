-- These are trigger/internal-service helpers, not public account-management RPCs.
-- Trigger owners retain execution, so signup and access-user changes continue to sync.
revoke execute on function public.sync_profile_access(uuid,text),public.sync_profiles_by_access_email(text),public.sync_profiles_for_access_user(),public.sync_profiles_for_access_user_lp_project() from public,anon,authenticated;
grant execute on function public.sync_profile_access(uuid,text),public.sync_profiles_by_access_email(text),public.sync_profiles_for_access_user(),public.sync_profiles_for_access_user_lp_project() to service_role;
revoke execute on function public.generate_lp_analysis(uuid,uuid) from public,anon;
grant execute on function public.generate_lp_analysis(uuid,uuid) to authenticated,service_role;
alter function public.protect_access_user_mutation() set search_path=public;
