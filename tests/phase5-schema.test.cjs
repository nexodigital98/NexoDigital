const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const sql = fs.readFileSync(path.join(__dirname, "..", "supabase", "migrations", "202612060001_phase5_saas.sql"), "utf8");

test("la migración crea las entidades SaaS esenciales", () => {
  for (const table of ["workspaces", "workspace_members", "workspace_subscriptions", "projects", "project_versions", "analytics_events", "custom_domains", "workspace_invites", "billing_events"]) {
    assert.ok(sql.includes("create table if not exists public." + table), table);
  }
});
test("todas las tablas tenant tienen RLS activado", () => {
  for (const table of ["workspaces", "workspace_members", "workspace_subscriptions", "projects", "project_versions", "analytics_events", "custom_domains", "workspace_invites", "billing_events"]) {
    assert.ok(sql.includes("alter table public." + table + " enable row level security;"), table);
  }
});
test("los proyectos publicados son públicos y los borradores quedan limitados a miembros", () => {
  assert.ok(sql.includes("using (status = 'published' or public.nexo_is_member(workspace_id));"));
  assert.ok(sql.includes("created_by = auth.uid() and public.nexo_has_role(workspace_id, array['owner','admin','editor'])"));
  assert.ok(!sql.includes("grant select on public.projects to anon"));
});
test("el cliente no puede modificar roles, estado de publicación ni estado DNS directamente", () => {
  assert.ok(sql.includes("grant update (name, data, updated_at) on public.projects to authenticated;"));
  assert.ok(!sql.includes("grant update on public.projects to authenticated;"));
  assert.ok(!sql.includes("grant update on public.custom_domains to authenticated;"));
  assert.ok(!sql.includes("grant update on public.workspace_members to authenticated;"));
  assert.ok(sql.includes("nexo_publish_project"));
  assert.ok(sql.includes("nexo_mark_domain_dns_verified"));
});
test("la publicación y verificación DNS tienen RPC con control de rol", () => {
  assert.ok(sql.includes("if not public.nexo_has_role(v_project.workspace_id, array['owner','admin','editor'])"));
  assert.ok(sql.includes("status = 'verifying', verified_at = now()"));
  assert.ok(sql.includes("domains_read_admin on public.custom_domains for select to authenticated"));
  assert.ok(!sql.includes("create policy domains_read_member on public.custom_domains"));
});
test("la gestión de equipo separa propietario y administrador", () => {
  for (const fn of ["nexo_manage_workspace_member", "nexo_remove_workspace_member", "nexo_revoke_workspace_invite"]) {
    assert.ok(sql.includes("create or replace function public." + fn));
  }
  assert.ok(sql.includes("Solo el propietario puede administrar el rol de administrador."));
  assert.ok(sql.includes("Solo el propietario puede revocar una invitación de administrador."));
  assert.ok(sql.includes("if coalesce(v_actor_role, '') not in ('owner','admin')"));
  assert.ok(sql.includes("on conflict (workspace_id, user_id) do nothing;"));
});
test("las invitaciones y dominios se crean con controles de caducidad y verificación", () => {
  assert.ok(sql.includes("revoked_at timestamptz"));
  assert.ok(sql.includes("verification_token text not null"));
  assert.ok(sql.includes("status text not null default 'pending_dns'"));
  assert.ok(sql.includes("role <> 'admin' or public.nexo_has_role(workspace_id, array['owner'])"));
});
test("analítica pública restringe eventos y aplica rate limit por proyecto", () => {
  assert.ok(sql.includes("event_type not in ('page_view','whatsapp_click','phone_click','email_click','social_click','cta_click')"));
  assert.ok(sql.includes("interval '1 minute') >= 120"));
  assert.ok(sql.includes("v_referrer := nullif(left(split_part("));
});
test("los delimitadores de funciones SQL están balanceados", () => {
  const delimiter = "$".repeat(2);
  assert.equal(sql.split("as " + delimiter).length - 1, sql.split(delimiter + ";").length - 1);
  assert.doesNotMatch(sql, /^as \$$|^\$;$/m);
});
