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
});
test("las publicaciones solo pueden modificarse mediante el RPC con comprobación de rol", () => {
  assert.ok(sql.includes("create or replace function public.nexo_publish_project("));
  assert.ok(sql.includes("if not public.nexo_has_role(v_project.workspace_id, array['owner','admin','editor'])"));
  assert.ok(sql.includes("grant execute on function public.nexo_publish_project(uuid,boolean,text,text) to authenticated;"));
  assert.ok(!sql.includes("grant select, insert, update, delete on public.projects"));
  assert.ok(sql.includes("grant update (name, data, updated_at) on public.projects to authenticated;"));
  assert.ok(!sql.includes("grant update on public.projects to authenticated;"));
});
test("no existe una política cliente para elevar roles o marcar dominios como activos", () => {
  assert.ok(!sql.includes("members_owner_manage"));
  assert.ok(!sql.includes("domains_update_admin"));
  assert.ok(sql.includes("nexo_accept_workspace_invite"));
  assert.ok(sql.includes("nexo_get_published_site"));
  assert.ok(!sql.includes("grant select on public.projects to anon"));
  assert.ok(sql.includes("grant insert (workspace_id, project_id, domain) on public.custom_domains to authenticated;"));
  assert.ok(sql.includes("pg_advisory_xact_lock(hashtextextended(new.workspace_id::text, 1))"));
  assert.ok(sql.includes("pg_advisory_xact_lock(hashtextextended(new.created_by::text, 3))"));
  assert.ok(!sql.includes("analytics_events_id_seq to anon"));
  assert.equal(sql.split("as " + "$".repeat(2)).length - 1, sql.split("$".repeat(2) + ";").length - 1);
});
test("los eventos públicos tienen una lista limitada y rate limit por proyecto", () => {
  assert.ok(sql.includes("event_type not in ('page_view','whatsapp_click','phone_click','email_click','social_click','cta_click')"));
  assert.ok(sql.includes("interval '1 minute') >= 120"));
  assert.ok(sql.includes("v_referrer := nullif(left(split_part("));
});
