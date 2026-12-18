"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");

test("la página publicada muestra primero la tarjeta y permite abrir la miniweb", () => {
  const source = fs.readFileSync(path.join(root, "NexoDigitalStudio", "public.mjs"), "utf8");
  assert.match(source, /renderCard/);
  assert.match(source, /renderMiniPage/);
  assert.match(source, /Más información/);
  assert.match(source, /Volver a la tarjeta/);
  assert.match(source, /public-card-stage/);
  assert.match(source, /public-details-stage/);
});

test("el diseño público carga los estilos del flujo tarjeta y miniweb", () => {
  const html = fs.readFileSync(path.join(root, "NexoDigitalStudio", "public.html"), "utf8");
  const css = fs.readFileSync(path.join(root, "NexoDigitalStudio", "public.css"), "utf8");
  assert.match(html, /public\.css/);
  assert.match(css, /\.business-card-preview/);
  assert.match(css, /\.public-more-button/);
  assert.match(css, /\.mini-page-preview/);
});

test("el Service Worker versiona la experiencia pública renovada", () => {
  const sw = fs.readFileSync(path.join(root, "NexoDigitalStudio", "sw.js"), "utf8");
  assert.match(sw, /nexodigital-studio-v6/);
});
