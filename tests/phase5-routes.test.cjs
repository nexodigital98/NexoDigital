const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");

function read(file) { return fs.readFileSync(path.join(root, file), "utf8"); }

test("la miniweb pública solo consulta la RPC de contenido publicado", () => {
  const api = read("netlify/functions/public-site.js");
  const sql = read("supabase/migrations/202612060001_phase5_saas.sql");
  const start = sql.indexOf("create or replace function public.nexo_get_published_site");
  const end = sql.indexOf("create or replace function public.nexo_publish_project");
  const publicFunction = sql.slice(start, end);
  assert.ok(api.includes("rpc/nexo_get_published_site"));
  assert.ok(publicFunction.includes("'data'"));
  assert.ok(!publicFunction.includes("'workspace_id'"));
  assert.ok(publicFunction.includes("p.status = 'published'"));
  assert.ok(!sql.includes("grant select on public.projects to anon"));
});

test("la publicación es un RPC autenticado y no un PATCH directo de estado", () => {
  const publish = read("netlify/functions/publish.js");
  const sql = read("supabase/migrations/202612060001_phase5_saas.sql");
  assert.ok(publish.includes('"rpc/nexo_publish_project"'));
  assert.ok(publish.includes("p_project_id: projectId"));
  assert.ok(!publish.includes('method: "PATCH"'));
  assert.ok(sql.includes("if not public.nexo_has_role(v_project.workspace_id, array['owner','admin','editor'])"));
});

test("todas las APIs privadas exigen usuario autenticado", () => {
  for (const file of [
    "workspaces.js", "projects.js", "publish.js", "versions.js", "analytics.js",
    "domains.js", "invites.js", "members.js", "verify-domain.js",
    "export-workspace.js", "project.js", "upload-asset.js"
  ]) {
    assert.ok(read("netlify/functions/" + file).includes("getUser(event)"), file);
  }
});

test("la verificación DNS valida formato, rol y TXT en el servidor", () => {
  const verify = read("netlify/functions/verify-domain.js");
  assert.ok(verify.includes("resolveTxt"));
  assert.ok(verify.includes("select=id,workspace_id,domain,verification_token,status"));
  assert.ok(verify.includes("workspace_members?workspace_id=eq."));
  assert.ok(verify.includes('["owner", "admin"].includes(membership[0].role)'));
  assert.ok(verify.includes("rpc/nexo_mark_domain_dns_verified"));
  const domains = read("netlify/functions/domains.js");
  assert.ok(domains.includes('"TXT"'));
  assert.ok(domains.includes("_nexo-verify."));
});

test("equipo e invitaciones usan RPC protegidas y exportación solo permite owner/admin", () => {
  const invites = read("netlify/functions/invites.js");
  const members = read("netlify/functions/members.js");
  const exportApi = read("netlify/functions/export-workspace.js");
  assert.ok(invites.includes('event.httpMethod === "GET"'));
  assert.ok(invites.includes("nexo_revoke_workspace_invite"));
  assert.ok(members.includes("nexo_manage_workspace_member"));
  assert.ok(members.includes("nexo_remove_workspace_member"));
  assert.ok(exportApi.includes('["owner", "admin"].includes(membership[0].role)'));
  assert.ok(exportApi.includes("projects"));
});

test("el Service Worker no cachea APIs y versiona los nuevos módulos Cloud", () => {
  const sw = read("NexoDigitalStudio/sw.js");
  assert.ok(sw.includes('url.pathname.startsWith("/.netlify/functions/")'));
  assert.ok(sw.includes("nexodigital-studio-v5"));
  assert.ok(sw.includes('"./cloud.mjs"'));
});

test("la interfaz aplica permisos de rol y ofrece gestión, DNS y exportación", () => {
  assert.ok(read("NexoDigitalStudio/index.html").includes('id="cloudSave"'));
  const cloud = read("NexoDigitalStudio/cloud.mjs");
  assert.ok(cloud.includes("async function refreshTeam()"));
  assert.ok(cloud.includes('if (currentRole !== "viewer") addButton(actions, "Editar"'));
  assert.ok(cloud.includes("Verificar DNS"));
  assert.ok(cloud.includes("revokeInvite(invite.id)"));
  assert.ok(cloud.includes("exportWorkspace(activeWorkspace)"));
  assert.ok(read("NexoDigitalStudio/cloud.html").includes('id="teamMemberList"'));
  assert.ok(read("NexoDigitalStudio/cloud.html").includes('id="exportWorkspace"'));
});
