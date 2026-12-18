-- Trigger-only SECURITY DEFINER functions must not be callable through the Data API.
-- PostgreSQL triggers execute these functions without granting callers EXECUTE.
revoke all on function public.nexo_add_workspace_owner() from public, anon, authenticated;
revoke all on function public.nexo_capture_project_version() from public, anon, authenticated;
revoke all on function public.nexo_enforce_project_limit() from public, anon, authenticated;
revoke all on function public.nexo_enforce_workspace_limit() from public, anon, authenticated;
revoke all on function public.nexo_handle_new_auth_user() from public, anon, authenticated;
