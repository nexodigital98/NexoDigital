const test = require("node:test");
const assert = require("node:assert/strict");
const { cleanText, slugify, validSlug, validDomain, validateProjectPayload, validEventType } = require("../netlify/functions/_shared/validation.cjs");

test("cleanText elimina controles y respeta el límite", () => {
  assert.equal(cleanText("Nexo\u0000 Digital\n", 8), "Nexo Dig");
});
test("slugify normaliza nombres para enlaces públicos", () => {
  assert.equal(slugify("Árbol & Café Profesional"), "arbol-cafe-profesional");
});
test("validSlug solo admite identificadores de ruta seguros", () => {
  assert.equal(validSlug("mi-negocio-2026"), true);
  assert.equal(validSlug("ab"), false);
  assert.equal(validSlug("../admin"), false);
  assert.equal(validSlug("Mi Sitio"), false);
});
test("validDomain acepta dominios DNS y rechaza entradas peligrosas", () => {
  assert.equal(validDomain("www.ejemplo.com"), true);
  assert.equal(validDomain("Sub.Dominio.ec"), true);
  assert.equal(validDomain("https://ejemplo.com"), false);
  assert.equal(validDomain("127.0.0.1"), false);
  assert.equal(validDomain("ejemplo.com/ruta"), false);
  assert.equal(validDomain("metadata.internal"), false);
  assert.equal(validDomain("localhost.local"), false);
  assert.equal(validDomain("servidor.test"), false);
});
test("validateProjectPayload requiere perfil y aplica límites de estructura", () => {
  assert.match(validateProjectPayload(null), /formato válido/);
  assert.equal(validateProjectPayload({ name: "Cliente", sections: [], gallery: [] }), null);
  assert.match(validateProjectPayload({ name: "Cliente", sections: Array(25).fill({}), gallery: [] }), /24 bloques/);
});
test("validateProjectPayload limita el JSON para sincronización", () => {
  assert.match(validateProjectPayload({ name: "Cliente", about: "x".repeat(4_500_001) }), /4.5 MB/);
});
test("eventos públicos se limitan a la lista permitida", () => {
  assert.equal(validEventType("page_view"), true);
  assert.equal(validEventType("purchase"), false);
  assert.equal(validEventType("login"), false);
});
