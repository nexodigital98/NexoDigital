-- Keep a single permissive SELECT policy for authenticated users.
-- Public visitors still use the separate anon-only published policy.
drop policy if exists projects_read_member_authenticated on public.projects;
drop policy if exists projects_read_published_authenticated on public.projects;
drop policy if exists projects_read_member_or_published_authenticated on public.projects;

create policy projects_read_member_or_published_authenticated on public.projects
for select to authenticated
using (
  status = 'published'
  or public.nexo_is_member(workspace_id)
);
