const test = require("node:test");
const assert = require("node:assert/strict");
const { createNetlifyEvent, sendNetlifyResponse } = require("../api/_adapter.cjs");

test("adapta método, cabeceras, cuerpo y query string al formato Netlify", () => {
  const event = createNetlifyEvent({
    method: "POST",
    url: "/.netlify/functions/projects?workspace_id=abc&tag=one&tag=two",
    headers: { authorization: "Bearer token" },
    body: { name: "Tarjeta" }
  });

  assert.equal(event.httpMethod, "POST");
  assert.equal(event.headers.authorization, "Bearer token");
  assert.deepEqual(JSON.parse(event.body), { name: "Tarjeta" });
  assert.equal(event.queryStringParameters.workspace_id, "abc");
  assert.deepEqual(event.queryStringParameters.tag, ["one", "two"]);
});

test("conserva un cuerpo de texto sin volver a serializarlo", () => {
  const event = createNetlifyEvent({ method: "POST", url: "/", body: "{\"ok\":true}" });
  assert.equal(event.body, "{\"ok\":true}");
});

test("transfiere status y cabeceras y finaliza respuestas vacías", () => {
  const headers = {};
  let ended = false;
  const res = {
    setHeader: (key, value) => { headers[key] = value; },
    end: (body) => { ended = true; assert.equal(body, undefined); }
  };
  sendNetlifyResponse(res, { statusCode: 204, headers: { "cache-control": "no-store" }, body: "" });
  assert.equal(res.statusCode, 204);
  assert.equal(headers["cache-control"], "no-store");
  assert.equal(ended, true);
});
