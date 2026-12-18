-- Public pages only expose rows already filtered by the published-project RLS policy.
-- Column-level SELECT grants keep anonymous API access limited to the public card payload.
grant select (id, name, slug, data, status) on public.projects to anon;
alter function public.nexo_get_published_site(text) security invoker;
