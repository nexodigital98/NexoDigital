-- Tighten public RPC execution and split public/member project reads.
-- Public site rendering and anonymous analytics remain available to anon only.
revoke all on function public.nexo_get_published_site(text) from public, anon, authenticated;
revoke all on function public.nexo_record_public_event(text, text, text, text) from public, anon, authenticated;
revoke all on function public.nexo_is_member(uuid) from public, anon, authenticated;
revoke all on function public.nexo_has_role(uuid, text[]) from public, anon, authenticated;
revoke all on function public.nexo_accept_workspace_invite(text) from public, anon, authenticated;
revoke all on function public.nexo_manage_workspace_member(uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.nexo_mark_domain_dns_verified(uuid) from public, anon, authenticated;
revoke all on function public.nexo_publish_project(uuid, boolean, text, text) from public, anon, authenticated;
revoke all on function public.nexo_remove_workspace_member(uuid, uuid) from public, anon, authenticated;
revoke all on function public.nexo_revoke_workspace_invite(uuid) from public, anon, authenticated;

grant execute on function public.nexo_get_published_site(text) to anon;
grant execute on function public.nexo_record_public_event(text, text, text, text) to anon;

grant execute on function public.nexo_is_member(uuid) to authenticated;
grant execute on function public.nexo_has_role(uuid, text[]) to authenticated;
grant execute on function public.nexo_accept_workspace_invite(text) to authenticated;
grant execute on function public.nexo_manage_workspace_member(uuid, uuid, text) to authenticated;
grant execute on function public.nexo_mark_domain_dns_verified(uuid) to authenticated;
grant execute on function public.nexo_publish_project(uuid, boolean, text, text) to authenticated;
grant execute on function public.nexo_remove_workspace_member(uuid, uuid) to authenticated;
grant execute on function public.nexo_revoke_workspace_invite(uuid) to authenticated;

-- The anon role only needs to see published projects. Workspace membership checks
-- belong exclusively to authenticated users.
drop policy if exists projects_read_member_or_published on public.projects;
drop policy if exists projects_read_published_anon on public.projects;
drop policy if exists projects_read_published_authenticated on public.projects;
drop policy if exists projects_read_member_authenticated on public.projects;

create policy projects_read_published_anon on public.projects
for select to anon
using (status = 'published');

create policy projects_read_published_authenticated on public.projects
for select to authenticated
using (status = 'published');

create policy projects_read_member_authenticated on public.projects
for select to authenticated
using (public.nexo_is_member(workspace_id));

-- Avoid per-row re-evaluation of auth.uid() in insert policies.
drop policy if exists projects_create_editor on public.projects;
create policy projects_create_editor on public.projects
for insert to authenticated
with check (
  created_by = (select auth.uid())
  and public.nexo_has_role(workspace_id, array['owner','admin','editor'])
);

drop policy if exists invites_create_admin on public.workspace_invites;
create policy invites_create_admin on public.workspace_invites
for insert to authenticated
with check (
  invited_by = (select auth.uid())
  and public.nexo_has_role(workspace_id, array['owner','admin'])
  and ((role <> 'admin') or public.nexo_has_role(workspace_id, array['owner']))
);

drop policy if exists workspaces_create_owner on public.workspaces;
create policy workspaces_create_owner on public.workspaces
for insert to authenticated
with check (created_by = (select auth.uid()));
