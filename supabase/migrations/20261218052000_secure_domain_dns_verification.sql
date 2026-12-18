-- Only the trusted server-side DNS verifier may activate a domain.
drop function if exists public.nexo_mark_domain_dns_verified(uuid);

create or replace function public.nexo_mark_domain_dns_verified(
  p_domain_id uuid,
  p_actor_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_domain public.custom_domains%rowtype;
begin
  if p_actor_id is null then
    raise exception 'No se pudo identificar al usuario que verificó el dominio.' using errcode = '42501';
  end if;

  select * into v_domain
  from public.custom_domains
  where id = p_domain_id
  for update;

  if not found then
    raise exception 'No se encontró el dominio.' using errcode = 'P0002';
  end if;

  if not exists (
    select 1
    from public.workspace_members
    where workspace_id = v_domain.workspace_id
      and user_id = p_actor_id
      and role in ('owner','admin')
  ) then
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

revoke all on function public.nexo_mark_domain_dns_verified(uuid, uuid) from public, anon, authenticated;
grant execute on function public.nexo_mark_domain_dns_verified(uuid, uuid) to service_role;
