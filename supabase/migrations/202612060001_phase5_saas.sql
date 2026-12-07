-- NexoDigital SaaS foundation — Supabase/PostgreSQL
-- Apply once in the Supabase SQL editor or with Supabase CLI migrations.

create extension if not exists pgcrypto;

create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,62}[a-z0-9]$'),
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.workspace_members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  user_email text,
  role text not null default 'owner' check (role in ('owner','admin','editor','viewer')),
  created_at timestamptz not null default now(),
  unique (workspace_id, user_id)
);
alter table public.workspace_members add column if not exists user_email text;
update public.workspace_members m set user_email = lower(u.email) from auth.users u where u.id = m.user_id and m.user_email is null;
create index if not exists workspace_members_user_idx on public.workspace_members(user_id);
create index if not exists workspace_members_workspace_idx on public.workspace_members(workspace_id);

create table if not exists public.workspace_subscriptions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null unique references public.workspaces(id) on delete cascade,
  plan_key text not null default 'free' check (plan_key in ('free','starter','pro','agency')),
  status text not null default 'active' check (status in ('trialing','active','past_due','canceled','incomplete')),
  provider text check (provider in ('manual','stripe','payphone','kushki')),
  provider_customer_id text,
  provider_subscription_id text,
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.nexo_is_member(p_workspace_id uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.workspace_members
    where workspace_id = p_workspace_id and user_id = auth.uid()
  );
$$;

create or replace function public.nexo_has_role(p_workspace_id uuid, p_roles text[])
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.workspace_members
    where workspace_id = p_workspace_id and user_id = auth.uid() and role = any(p_roles)
  );
$$;

create or replace function public.nexo_enforce_workspace_limit()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(new.created_by::text, 3));
  if exists (
    select 1
    from public.workspaces w
    left join public.workspace_subscriptions s on s.workspace_id = w.id
    where w.created_by = new.created_by
      and coalesce(case when s.status in ('active','trialing') then s.plan_key else 'free' end, 'free') = 'free'
  ) then
    raise exception 'El plan Free permite un solo espacio de trabajo. Actualiza tu plan para crear otro.'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

drop trigger if exists nexo_workspace_limit on public.workspaces;
create trigger nexo_workspace_limit before insert on public.workspaces
for each row execute function public.nexo_enforce_workspace_limit();

create or replace function public.nexo_add_workspace_owner()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.workspace_members(workspace_id, user_id, user_email, role)
  select new.id, new.created_by, lower(u.email), 'owner'
  from auth.users u where u.id = new.created_by
  on conflict (workspace_id, user_id) do nothing;

  insert into public.workspace_subscriptions(workspace_id, plan_key, status)
  values (new.id, 'free', 'active')
  on conflict (workspace_id) do nothing;
  return new;
end;
$$;



drop trigger if exists nexo_workspace_owner on public.workspaces;
create trigger nexo_workspace_owner after insert on public.workspaces
for each row execute function public.nexo_add_workspace_owner();

create or replace function public.nexo_handle_new_auth_user()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  v_name text;
  v_slug text;
begin
  v_name := coalesce(nullif(trim(new.raw_user_meta_data->>'workspace_name'), ''), nullif(split_part(coalesce(new.email, 'Mi cuenta'), '@', 1), ''), 'Mi espacio');
  v_slug := left(trim(both '-' from regexp_replace(lower(v_name), '[^a-z0-9]+', '-', 'g')), 38);
  if length(v_slug) < 2 then v_slug := 'nexo'; end if;
  v_slug := v_slug || '-' || left(replace(new.id::text, '-', ''), 8);
  insert into public.workspaces(name, slug, created_by)
  values (left(v_name, 80), v_slug, new.id)
  on conflict (slug) do nothing;
  return new;
end;
$$;

drop trigger if exists nexo_auth_user_created on auth.users;
create trigger nexo_auth_user_created after insert on auth.users
for each row execute function public.nexo_handle_new_auth_user();

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  created_by uuid not null references auth.users(id),
  name text not null check (char_length(name) between 1 and 100),
  slug text unique,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint projects_slug_format check (slug is null or slug ~ '^[a-z0-9][a-z0-9-]{1,46}[a-z0-9]$')
);
create index if not exists projects_workspace_updated_idx on public.projects(workspace_id, updated_at desc);
create index if not exists projects_status_slug_idx on public.projects(status, slug) where status = 'published';

create table if not exists public.project_versions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  version integer not null,
  name text not null,
  data jsonb not null,
  created_by uuid references auth.users(id) on delete set null,
  note text not null default 'Guardado automático',
  created_at timestamptz not null default now(),
  unique (project_id, version)
);
create index if not exists project_versions_lookup_idx on public.project_versions(project_id, version desc);

create or replace function public.nexo_capture_project_version()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  v_next integer;
begin
  perform pg_advisory_xact_lock(hashtextextended(new.id::text, 2));
  if tg_op = 'UPDATE' and new.data is not distinct from old.data and new.name is not distinct from old.name then
    return new;
  end if;
  select coalesce(max(version), 0) + 1 into v_next
  from public.project_versions where project_id = new.id;
  insert into public.project_versions(project_id, workspace_id, version, name, data, created_by, note)
  values (new.id, new.workspace_id, v_next, new.name, new.data, coalesce(auth.uid(), new.created_by),
    case when tg_op = 'INSERT' then 'Versión inicial' else 'Guardado automático' end);
  return new;
end;
$$;

drop trigger if exists nexo_project_version on public.projects;
create trigger nexo_project_version after insert or update on public.projects
for each row execute function public.nexo_capture_project_version();

create or replace function public.nexo_enforce_project_limit()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  v_plan text;
  v_limit integer;
  v_count integer;
begin
  perform pg_advisory_xact_lock(hashtextextended(new.workspace_id::text, 1));
  select plan_key into v_plan
  from public.workspace_subscriptions
  where workspace_id = new.workspace_id and status in ('active','trialing');
  v_plan := coalesce(v_plan, 'free');
  v_limit := case v_plan when 'starter' then 10 when 'pro' then 50 when 'agency' then 250 else 3 end;
  select count(*) into v_count from public.projects where workspace_id = new.workspace_id;
  if v_count >= v_limit then
    raise exception 'El plan % permite hasta % proyectos. Actualiza tu plan para crear más.', v_plan, v_limit
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

drop trigger if exists nexo_project_limit on public.projects;
create trigger nexo_project_limit before insert on public.projects
for each row execute function public.nexo_enforce_project_limit();

create table if not exists public.analytics_events (
  id bigint generated always as identity primary key,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  event_type text not null check (event_type in ('page_view','whatsapp_click','phone_click','email_click','social_click','cta_click')),
  target text,
  referrer_host text,
  created_at timestamptz not null default now()
);
create index if not exists analytics_events_workspace_date_idx on public.analytics_events(workspace_id, created_at desc);
create index if not exists analytics_events_project_date_idx on public.analytics_events(project_id, created_at desc);

create or replace function public.nexo_get_published_site(p_slug text)
returns jsonb language sql stable security definer set search_path = public
as $$
  select jsonb_build_object(
    'id', p.id,
    'name', p.name,
    'slug', p.slug,
    'data', p.data,
    'status', p.status
  )
  from public.projects p
  where p.slug = p_slug and p.status = 'published'
  limit 1;
$$;

create or replace function public.nexo_publish_project(
  p_project_id uuid,
  p_published boolean,
  p_slug text default null,
  p_public_url text default null
)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  v_project public.projects%rowtype;
  v_slug text;
begin
  select * into v_project
  from public.projects
  where id = p_project_id
  for update;
  if not found then
    raise exception 'No se encontró el proyecto.' using errcode = 'P0002';
  end if;
  if not public.nexo_has_role(v_project.workspace_id, array['owner','admin','editor']) then
    raise exception 'No tienes permisos para publicar este proyecto.' using errcode = '42501';
  end if;

  if p_published then
    v_slug := lower(trim(coalesce(p_slug, '')));
    if v_slug !~ '^[a-z0-9][a-z0-9-]{1,46}[a-z0-9]$' then
      raise exception 'El enlace público no tiene un slug válido.' using errcode = '22023';
    end if;
    if p_public_url is null
      or p_public_url !~ '^https://[^/]+/p/[a-z0-9][a-z0-9-]{1,46}[a-z0-9]$'
      or right(p_public_url, length('/p/' || v_slug)) <> '/p/' || v_slug then
      raise exception 'La URL canónica no es válida.' using errcode = '22023';
    end if;
    update public.projects
    set slug = v_slug,
        status = 'published',
        published_at = now(),
        updated_at = now(),
        data = jsonb_set(coalesce(data, '{}'::jsonb), '{publicUrl}', to_jsonb(p_public_url), true)
    where id = p_project_id;
  else
    update public.projects
    set status = 'draft',
        published_at = null,
        updated_at = now(),
        data = jsonb_set(coalesce(data, '{}'::jsonb), '{publicUrl}', to_jsonb(''::text), true)
    where id = p_project_id;
  end if;

  select * into v_project from public.projects where id = p_project_id;
  return jsonb_build_object(
    'id', v_project.id,
    'name', v_project.name,
    'slug', v_project.slug,
    'status', v_project.status,
    'published_at', v_project.published_at,
    'updated_at', v_project.updated_at,
    'publicUrl', v_project.data->>'publicUrl'
  );
end;
$$;

create or replace function public.nexo_record_public_event(
  p_slug text,
  p_event_type text,
  p_target text default null,
  p_referrer text default null
)
returns void language plpgsql security definer set search_path = public
as $$
declare
  v_project public.projects%rowtype;
  v_referrer text;
begin
  if p_event_type not in ('page_view','whatsapp_click','phone_click','email_click','social_click','cta_click') then
    raise exception 'Tipo de evento no permitido' using errcode = 'invalid_parameter_value';
  end if;
  select * into v_project from public.projects
  where slug = p_slug and status = 'published' limit 1;
  if not found then return; end if;
  v_referrer := nullif(left(split_part(regexp_replace(coalesce(p_referrer, ''), '^https?://', '', 'i'), '/', 1), 160), '');
  perform pg_advisory_xact_lock(hashtextextended(v_project.id::text, 0));
  if (select count(*) from public.analytics_events
      where project_id = v_project.id and created_at > now() - interval '1 minute') >= 120 then
    return;
  end if;
  insert into public.analytics_events(workspace_id, project_id, event_type, target, referrer_host)
  values (v_project.workspace_id, v_project.id, p_event_type, left(coalesce(p_target, ''), 160), v_referrer);
end;
$$;

create table if not exists public.custom_domains (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  domain text not null unique,
  status text not null default 'pending_dns'
    check (status in ('awaiting_provider_setup','pending_dns','verifying','active','failed','removed')),
  dns_target text,
  verification_token text not null default replace(gen_random_uuid()::text, '-', ''),
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint custom_domains_format check (domain = lower(domain) and domain !~ '[/@: ]')
);
create index if not exists custom_domains_workspace_idx on public.custom_domains(workspace_id);

create table if not exists public.workspace_invites (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  email text not null,
  role text not null check (role in ('admin','editor','viewer')),
  token_hash text not null unique,
  invited_by uuid not null references auth.users(id),
  expires_at timestamptz not null,
  accepted_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.workspace_invites add column if not exists revoked_at timestamptz;
create index if not exists workspace_invites_workspace_idx on public.workspace_invites(workspace_id);

create table if not exists public.billing_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  provider_event_id text not null unique,
  event_type text not null,
  payload jsonb not null default '{}'::jsonb,
  processed_at timestamptz,
  created_at timestamptz not null default now()
);

create or replace function public.nexo_accept_workspace_invite(p_token_hash text)
returns jsonb language plpgsql security definer set search_path = public, auth
as $$
declare
  v_invite public.workspace_invites%rowtype;
  v_email text;
begin
  select lower(email) into v_email from auth.users where id = auth.uid();
  if v_email is null then raise exception 'Inicia sesión antes de aceptar la invitación.'; end if;
  select * into v_invite from public.workspace_invites
  where token_hash = p_token_hash and lower(email) = v_email
    and accepted_at is null and revoked_at is null and expires_at > now()
  limit 1 for update;
  if not found then raise exception 'Invitación inexistente, vencida o enviada a otro correo.'; end if;
  insert into public.workspace_members(workspace_id, user_id, user_email, role)
  values (v_invite.workspace_id, auth.uid(), v_email, v_invite.role)
  on conflict (workspace_id, user_id) do nothing;
  update public.workspace_invites set accepted_at = now() where id = v_invite.id;
  return jsonb_build_object('workspace_id', v_invite.workspace_id);
end;
$$;


create or replace function public.nexo_manage_workspace_member(
  p_workspace_id uuid,
  p_user_id uuid,
  p_role text
)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  v_member public.workspace_members%rowtype;
  v_actor_role text;
begin
  if p_role not in ('admin','editor','viewer') then
    raise exception 'Rol de miembro no válido.' using errcode = '22023';
  end if;
  select role into v_actor_role
  from public.workspace_members
  where workspace_id = p_workspace_id and user_id = auth.uid();
  if coalesce(v_actor_role, '') not in ('owner','admin') then
    raise exception 'Solo el propietario o un administrador puede gestionar el equipo.' using errcode = '42501';
  end if;
  if auth.uid() = p_user_id then
    raise exception 'No puedes cambiar tu propio rol.' using errcode = '42501';
  end if;
  select * into v_member
  from public.workspace_members
  where workspace_id = p_workspace_id and user_id = p_user_id
  for update;
  if not found then
    raise exception 'El colaborador no pertenece a este espacio.' using errcode = 'P0002';
  end if;
  if v_member.role = 'owner' then
    raise exception 'El propietario principal no puede ser modificado desde esta pantalla.' using errcode = '42501';
  end if;
  if v_actor_role = 'admin' and (v_member.role = 'admin' or p_role = 'admin') then
    raise exception 'Solo el propietario puede administrar el rol de administrador.' using errcode = '42501';
  end if;
  update public.workspace_members
  set role = p_role
  where workspace_id = p_workspace_id and user_id = p_user_id;
  return jsonb_build_object('workspace_id', p_workspace_id, 'user_id', p_user_id, 'email', v_member.user_email, 'role', p_role);
end;
$$;

create or replace function public.nexo_remove_workspace_member(
  p_workspace_id uuid,
  p_user_id uuid
)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  v_member public.workspace_members%rowtype;
  v_actor_role text;
begin
  select role into v_actor_role
  from public.workspace_members
  where workspace_id = p_workspace_id and user_id = auth.uid();
  if coalesce(v_actor_role, '') not in ('owner','admin') then
    raise exception 'Solo el propietario o un administrador puede gestionar el equipo.' using errcode = '42501';
  end if;
  select * into v_member
  from public.workspace_members
  where workspace_id = p_workspace_id and user_id = p_user_id
  for update;
  if not found then
    raise exception 'El colaborador no pertenece a este espacio.' using errcode = 'P0002';
  end if;
  if v_member.role = 'owner' then
    raise exception 'No se puede retirar al propietario principal.' using errcode = '42501';
  end if;
  if v_actor_role = 'admin' and v_member.role = 'admin' and auth.uid() <> p_user_id then
    raise exception 'Un administrador no puede retirar a otro administrador.' using errcode = '42501';
  end if;
  delete from public.workspace_members
  where workspace_id = p_workspace_id and user_id = p_user_id;
  return jsonb_build_object('workspace_id', p_workspace_id, 'user_id', p_user_id, 'removed', true);
end;
$$;

create or replace function public.nexo_revoke_workspace_invite(p_invite_id uuid)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  v_invite public.workspace_invites%rowtype;
  v_actor_role text;
begin
  select * into v_invite from public.workspace_invites
  where id = p_invite_id
  for update;
  if not found then
    raise exception 'No se encontró la invitación.' using errcode = 'P0002';
  end if;
  select role into v_actor_role from public.workspace_members
  where workspace_id = v_invite.workspace_id and user_id = auth.uid();
  if coalesce(v_actor_role, '') not in ('owner','admin') then
    raise exception 'No tienes permisos para revocar invitaciones.' using errcode = '42501';
  end if;
  if v_invite.role = 'admin' and v_actor_role <> 'owner' then
    raise exception 'Solo el propietario puede revocar una invitación de administrador.' using errcode = '42501';
  end if;
  if v_invite.accepted_at is not null then
    raise exception 'La invitación ya fue aceptada.' using errcode = '22023';
  end if;
  if v_invite.revoked_at is null then
    update public.workspace_invites set revoked_at = now() where id = p_invite_id;
  end if;
  return jsonb_build_object('id', p_invite_id, 'revoked', true);
end;
$$;

create or replace function public.nexo_mark_domain_dns_verified(p_domain_id uuid)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  v_domain public.custom_domains%rowtype;
begin
  select * into v_domain from public.custom_domains
  where id = p_domain_id
  for update;
  if not found then
    raise exception 'No se encontró el dominio.' using errcode = 'P0002';
  end if;
  if not public.nexo_has_role(v_domain.workspace_id, array['owner','admin']) then
    raise exception 'Solo el propietario o un administrador puede verificar dominios.' using errcode = '42501';
  end if;
  if v_domain.status = 'removed' then
    raise exception 'El dominio fue retirado.' using errcode = '22023';
  end if;
  if v_domain.verified_at is null then
    update public.custom_domains
    set status = 'verifying', verified_at = now(), updated_at = now()
    where id = p_domain_id;
  end if;
  return jsonb_build_object(
    'id', p_domain_id,
    'domain', v_domain.domain,
    'status', 'verifying',
    'verified_at', coalesce(v_domain.verified_at, now())
  );
end;
$$;

-- Row-level security: every tenant-owned row is scoped to a workspace membership.
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.workspace_subscriptions enable row level security;
alter table public.projects enable row level security;
alter table public.project_versions enable row level security;
alter table public.analytics_events enable row level security;
alter table public.custom_domains enable row level security;
alter table public.workspace_invites enable row level security;
alter table public.billing_events enable row level security;

drop policy if exists workspaces_read_member on public.workspaces;
create policy workspaces_read_member on public.workspaces for select to authenticated
using (public.nexo_is_member(id));
drop policy if exists workspaces_create_owner on public.workspaces;
create policy workspaces_create_owner on public.workspaces for insert to authenticated
with check (created_by = auth.uid());
drop policy if exists workspaces_update_admin on public.workspaces;
create policy workspaces_update_admin on public.workspaces for update to authenticated
using (public.nexo_has_role(id, array['owner','admin']))
with check (public.nexo_has_role(id, array['owner','admin']));

drop policy if exists members_read_workspace on public.workspace_members;
create policy members_read_workspace on public.workspace_members for select to authenticated
using (public.nexo_is_member(workspace_id));

drop policy if exists subscriptions_read_owner on public.workspace_subscriptions;
create policy subscriptions_read_owner on public.workspace_subscriptions for select to authenticated
using (public.nexo_has_role(workspace_id, array['owner','admin']));

drop policy if exists projects_read_member_or_published on public.projects;
create policy projects_read_member_or_published on public.projects for select to anon, authenticated
using (status = 'published' or public.nexo_is_member(workspace_id));
drop policy if exists projects_create_editor on public.projects;
create policy projects_create_editor on public.projects for insert to authenticated
with check (created_by = auth.uid() and public.nexo_has_role(workspace_id, array['owner','admin','editor']));
drop policy if exists projects_update_editor on public.projects;
create policy projects_update_editor on public.projects for update to authenticated
using (public.nexo_has_role(workspace_id, array['owner','admin','editor']))
with check (public.nexo_has_role(workspace_id, array['owner','admin','editor']));
drop policy if exists projects_delete_admin on public.projects;
create policy projects_delete_admin on public.projects for delete to authenticated
using (public.nexo_has_role(workspace_id, array['owner','admin']));

drop policy if exists versions_read_member on public.project_versions;
create policy versions_read_member on public.project_versions for select to authenticated
using (public.nexo_is_member(workspace_id));

drop policy if exists analytics_read_member on public.analytics_events;
create policy analytics_read_member on public.analytics_events for select to authenticated
using (public.nexo_is_member(workspace_id));

drop policy if exists domains_read_member on public.custom_domains;
drop policy if exists domains_read_admin on public.custom_domains;
create policy domains_read_admin on public.custom_domains for select to authenticated
using (public.nexo_has_role(workspace_id, array['owner','admin']));
drop policy if exists domains_create_admin on public.custom_domains;
create policy domains_create_admin on public.custom_domains for insert to authenticated
with check (public.nexo_has_role(workspace_id, array['owner','admin']) and exists (select 1 from public.projects p where p.id = custom_domains.project_id and p.workspace_id = custom_domains.workspace_id));
drop policy if exists invites_read_admin on public.workspace_invites;
create policy invites_read_admin on public.workspace_invites for select to authenticated
using (public.nexo_has_role(workspace_id, array['owner','admin']));
drop policy if exists invites_create_admin on public.workspace_invites;
create policy invites_create_admin on public.workspace_invites for insert to authenticated
with check (invited_by = auth.uid() and public.nexo_has_role(workspace_id, array['owner','admin']) and (role <> 'admin' or public.nexo_has_role(workspace_id, array['owner'])));

-- Storage bucket is public for published image URLs; uploads and deletes remain workspace-scoped.
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('nexodigital-assets','nexodigital-assets',true,4194304,array['image/png','image/jpeg','image/webp'])
on conflict (id) do nothing;

drop policy if exists nexo_assets_public_read on storage.objects;
create policy nexo_assets_public_read on storage.objects for select
using (bucket_id = 'nexodigital-assets');
drop policy if exists nexo_assets_member_upload on storage.objects;
create policy nexo_assets_member_upload on storage.objects for insert to authenticated
with check (
  bucket_id = 'nexodigital-assets'
  and exists (
    select 1 from public.workspace_members m
    where m.user_id = auth.uid()
      and m.workspace_id::text = (storage.foldername(name))[1]
      and m.role in ('owner','admin','editor')
  )
);
drop policy if exists nexo_assets_admin_delete on storage.objects;
create policy nexo_assets_admin_delete on storage.objects for delete to authenticated
using (
  bucket_id = 'nexodigital-assets'
  and exists (
    select 1 from public.workspace_members m
    where m.user_id = auth.uid()
      and m.role in ('owner','admin')
      and m.workspace_id::text = (storage.foldername(name))[1]
  )
);

revoke all on function public.nexo_is_member(uuid) from public;
revoke all on function public.nexo_has_role(uuid,text[]) from public;
grant execute on function public.nexo_is_member(uuid) to anon, authenticated;
grant execute on function public.nexo_has_role(uuid,text[]) to authenticated;
revoke all on function public.nexo_get_published_site(text) from public;
grant execute on function public.nexo_get_published_site(text) to anon, authenticated;
revoke all on function public.nexo_record_public_event(text,text,text,text) from public;
grant execute on function public.nexo_record_public_event(text,text,text,text) to anon, authenticated;

revoke all on function public.nexo_manage_workspace_member(uuid,uuid,text) from public;
grant execute on function public.nexo_manage_workspace_member(uuid,uuid,text) to authenticated;
revoke all on function public.nexo_remove_workspace_member(uuid,uuid) from public;
grant execute on function public.nexo_remove_workspace_member(uuid,uuid) to authenticated;
revoke all on function public.nexo_revoke_workspace_invite(uuid) from public;
grant execute on function public.nexo_revoke_workspace_invite(uuid) to authenticated;
revoke all on function public.nexo_mark_domain_dns_verified(uuid) from public;
grant execute on function public.nexo_mark_domain_dns_verified(uuid) to authenticated;
revoke all on function public.nexo_accept_workspace_invite(text) from public;
grant execute on function public.nexo_accept_workspace_invite(text) to authenticated;

revoke all on public.workspaces from anon, authenticated;
revoke all on public.workspace_members from anon, authenticated;
revoke all on public.workspace_subscriptions from anon, authenticated;
revoke all on public.projects from anon, authenticated;
revoke all on public.project_versions from anon, authenticated;
revoke all on public.analytics_events from anon, authenticated;
revoke all on public.custom_domains from anon, authenticated;
revoke all on public.workspace_invites from anon, authenticated;
revoke all on public.billing_events from anon, authenticated;

grant select, insert on public.workspaces to authenticated;
grant select on public.workspace_members, public.workspace_subscriptions, public.project_versions, public.analytics_events to authenticated;
grant select, delete on public.projects to authenticated;
grant insert (workspace_id, created_by, name, data) on public.projects to authenticated;
grant update (name, data, updated_at) on public.projects to authenticated;
grant select on public.custom_domains to authenticated;
grant insert (workspace_id, project_id, domain) on public.custom_domains to authenticated;
grant select on public.workspace_invites to authenticated;
grant insert (workspace_id, email, role, token_hash, invited_by, expires_at) on public.workspace_invites to authenticated;

revoke all on function public.nexo_publish_project(uuid,boolean,text,text) from public;
grant execute on function public.nexo_publish_project(uuid,boolean,text,text) to authenticated;
