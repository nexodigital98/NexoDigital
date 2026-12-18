const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");

test("los iconos del manifiesto PWA existen en el repositorio", () => {
  const raw = fs.readFileSync(path.join(root, "manifest.json"), "utf8").replace(/^\uFEFF/, "");
  const manifest = JSON.parse(raw);
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length > 0, "El manifiesto debe declarar iconos.");
  for (const icon of manifest.icons) {
    const relative = decodeURIComponent(icon.src).replace(/^\.\//, "");
    assert.ok(fs.existsSync(path.join(root, relative)), `No existe el icono PWA: ${icon.src}`);
  }
});

test("todos los recursos locales precargados por el service worker existen", () => {
  const source = fs.readFileSync(path.join(root, "sw.js"), "utf8");
  const match = source.match(/const ASSETS\s*=\s*\[([\s\S]*?)\];/);
  assert.ok(match, "No se encontró la lista ASSETS del service worker.");
  const assets = [...match[1].matchAll(/['"]([^'"]+)['"]/g)].map(item => item[1]);
  const localAssets = assets.filter(asset => !/^https?:\/\//i.test(asset));
  assert.ok(localAssets.length > 0, "Debe existir una lista de recursos locales.");
  for (const asset of localAssets) {
    const relative = decodeURIComponent(asset).replace(/^\.\//, "");
    assert.ok(fs.existsSync(path.join(root, relative)), `No existe el recurso offline: ${asset}`);
  }
});
