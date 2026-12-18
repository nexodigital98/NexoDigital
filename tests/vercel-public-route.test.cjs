const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");

test("Vercel sirve las mini páginas publicadas desde la página pública del Studio", () => {
  const config = JSON.parse(fs.readFileSync(path.join(root, "vercel.json"), "utf8"));
  const route = config.rewrites.find(item => item.source === "/p/:slug");
  assert.ok(route, "Falta la ruta pública /p/:slug.");
  assert.equal(route.destination, "/NexoDigitalStudio/public.html");
  assert.ok(fs.existsSync(path.join(root, "NexoDigitalStudio", "public.html")));
});

test("las llamadas a funciones Netlify conservan el adaptador Vercel", () => {
  const config = JSON.parse(fs.readFileSync(path.join(root, "vercel.json"), "utf8"));
  assert.ok(config.rewrites.some(item =>
    item.source === "/.netlify/functions/:name" && item.destination === "/api/:name"
  ));
  assert.ok(fs.existsSync(path.join(root, "api", "[name].js")));
  assert.ok(fs.existsSync(path.join(root, "api", "_adapter.cjs")));
});

test("el build estático no expone el código fuente de las funciones API", () => {
  assert.ok(!fs.existsSync(path.join(root, "dist", "api")), "El código de api/ no debe copiarse al directorio público.");
});
