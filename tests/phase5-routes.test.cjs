const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");

function read(file) { return fs.readFileSync(path.join(root, file), "utf8"); }

test("la capa pública consulta una función RPC que solo devuelve campos publicados", () => {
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
test("la publicación usa el RPC autenticado y no un PATCH directo de columnas de estado", () => {
  const publish = read("netlify/functions/publish.js");
  assert.ok(publish.includes('"rpc/nexo_publish_project"'));
  assert.ok(publish.includes("p_project_id: projectId"));
  assert.ok(!publish.includes('method: "PATCH"'));
});
test("las APIs privadas exigen un usuario autenticado y las imágenes se suben por JWT", () => {
  for (const file of ["workspaces.js", "projects.js", "publish.js", "versions.js", "analytics.js", "domains.js", "invites.js", "project.js", "upload-asset.js"]) {
    assert.ok(read("netlify/functions/" + file).includes("getUser(event)"), file);
  }
  const upload = read("netlify/functions/upload-asset.js");
  assert.ok(upload.includes("storage/v1/object/nexodigital-assets/"));
  assert.ok(upload.includes("hasMatchingSignature"));
});
test("el Service Worker nunca almacena respuestas de funciones privadas", () => {
  const sw = read("NexoDigitalStudio/sw.js");
  assert.ok(sw.includes('url.pathname.startsWith("/.netlify/functions/")'));
});
test("la interfaz integra guardar en nube, recuperación de contraseña y publicación pública", () => {
  assert.ok(read("NexoDigitalStudio/index.html").includes('id="cloudSave"'));
  assert.ok(read("NexoDigitalStudio/editor.mjs").includes("saveCloudProject(profile)"));
  assert.ok(read("NexoDigitalStudio/cloud.html").includes('id="authForm"'));
  assert.ok(read("NexoDigitalStudio/cloud.html").includes('id="forgotPassword"'));
  assert.ok(read("NexoDigitalStudio/public.mjs").includes('track("page_view")'));
  assert.ok(read("NexoDigitalStudio/public.html").includes('src="/NexoDigitalStudio/public.mjs"'));
});
