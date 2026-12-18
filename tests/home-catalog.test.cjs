"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const catalog = JSON.parse(fs.readFileSync(path.join(root, "data", "templates-catalog.json"), "utf8"));

test("el catálogo contiene exactamente las 40 plantillas sectoriales existentes", () => {
  assert.equal(catalog.length, 40);
  assert.equal(new Set(catalog.map(item => item.id)).size, 40);
  for (const item of catalog) {
    assert.ok(item.id && item.name && item.category && item.description, "Cada plantilla debe tener metadatos completos.");
    assert.ok(fs.existsSync(path.join(root, item.id, "index.html")), item.id + " debe conservar su página original.");
    assert.ok(fs.existsSync(path.join(root, item.id, "admin", "index.html")), item.id + " debe conservar su editor original.");
    assert.ok(fs.existsSync(path.join(root, item.id, "data", "content.json")), item.id + " debe conservar sus datos heredados.");
    const original = fs.readFileSync(path.join(root, item.id, "index.html"), "utf8");
    assert.match(original, /id="card-screen"/, item.id + " debe conservar su tarjeta original.");
    assert.match(original, /id="landing-screen"/, item.id + " debe conservar su mini página original.");
    assert.match(original, /btn-flip-info/, item.id + " debe conservar el botón Más Información.");
    assert.match(original, /nexus-cms\\.js/, item.id + " debe poder recibir los datos personalizados.");
  }
});

test("la página principal conserva accesos al catálogo, Studio y panel Cloud", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.match(html, /id="plantillas"/);
  assert.match(html, /href="\/NexoDigitalStudio\/index\.html"/);
  assert.match(html, /href="\/NexoDigitalStudio\/cloud\.html"/);
  assert.match(html, /catalog-data\.js/);
  assert.match(html, /home\.js/);
  assert.match(html, /home\.css/);
});

test("el Studio original no se redirige al catálogo y mantiene su editor Cloud", () => {
  const html = fs.readFileSync(path.join(root, "NexoDigitalStudio", "index.html"), "utf8");
  assert.match(html, /id="cloudSave"/);
  assert.match(html, /editor\.mjs/);
  assert.doesNotMatch(html, /window\.location\.replace\('\/#plantillas'\)/);
});

test("cada tarjeta del catálogo enlaza a la página y al editor sectorial originales", () => {
  const js = fs.readFileSync(path.join(root, "home.js"), "utf8");
  assert.ok(js.includes('preview.href = "/" + encodeURIComponent(item.id) + "/index.html";'));
  assert.ok(js.includes('edit.href = "/" + encodeURIComponent(item.id) + "/admin/index.html";'));
});
