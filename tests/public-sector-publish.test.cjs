"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");

test("el adaptador conserva los datos del proyecto al pasar a una plantilla original", () => {
  const adapter = fs.readFileSync(path.join(root, "NexoDigitalStudio", "legacy-publish.mjs"), "utf8");
  for (const key of ["card_name", "card_slogan", "hero_desc", "redes", "imagenes", "secciones"]) {
    assert.ok(adapter.includes(key), "Debe adaptar " + key);
  }
  assert.ok(adapter.includes("sec-servicios"));
  assert.ok(adapter.includes("sec-perfil"));
  assert.ok(adapter.includes("sec-faq"));
});

test("la publicación sectorial carga el HTML original y envía datos al CMS del iframe", () => {
  const publicJs = fs.readFileSync(path.join(root, "NexoDigitalStudio", "public.mjs"), "utf8");
  const cms = fs.readFileSync(path.join(root, "nexus-cms.js"), "utf8");
  assert.match(publicJs, /\/index\.html\?nexoEmbed=1/);
  assert.match(publicJs, /postMessage\(\{ type: "nexus-preview", content: payload \}/);
  assert.match(publicJs, /btn-flip-info/);
  assert.match(cms, /nexoEmbed/);
  assert.match(cms, /event\.source!==window\.parent/);
});

test("las plantillas conservan sus diseños y botones originales", () => {
  for (const sector of ["Abogado", "GimnasioEntrenador", "Restaurante", "Dentista"]) {
    const html = fs.readFileSync(path.join(root, sector, "index.html"), "utf8");
    assert.match(html, /id="card-screen"/);
    assert.match(html, /id="landing-screen"/);
    assert.match(html, /btn-flip-info/);
    assert.match(html, /nexus-cms\.js/);
  }
});
