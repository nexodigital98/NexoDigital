const { createNetlifyEvent, sendNetlifyResponse } = require("./_adapter.cjs");

// Static imports keep every supported endpoint visible to Vercel's function bundler.
const handlers = {
  analytics: require("../netlify/functions/analytics.js").handler,
  "auth-config": require("../netlify/functions/auth-config.js").handler,
  domains: require("../netlify/functions/domains.js").handler,
  "export-workspace": require("../netlify/functions/export-workspace.js").handler,
  invites: require("../netlify/functions/invites.js").handler,
  members: require("../netlify/functions/members.js").handler,
  project: require("../netlify/functions/project.js").handler,
  projects: require("../netlify/functions/projects.js").handler,
  "public-site": require("../netlify/functions/public-site.js").handler,
  publish: require("../netlify/functions/publish.js").handler,
  "track-event": require("../netlify/functions/track-event.js").handler,
  "upload-asset": require("../netlify/functions/upload-asset.js").handler,
  "verify-domain": require("../netlify/functions/verify-domain.js").handler,
  versions: require("../netlify/functions/versions.js").handler,
  workspaces: require("../netlify/functions/workspaces.js").handler
};

module.exports = async function vercelNetlifyFunctionAdapter(req, res) {
  const name = Array.isArray(req.query?.name) ? req.query.name[0] : req.query?.name;
  const handler = handlers[String(name || "")];
  if (!handler) {
    res.statusCode = 404;
    res.setHeader("content-type", "application/json; charset=utf-8");
    res.end(JSON.stringify({ error: "Función no encontrada." }));
    return;
  }

  try {
    const result = await handler(createNetlifyEvent(req));
    sendNetlifyResponse(res, result);
  } catch {
    res.statusCode = 500;
    res.setHeader("content-type", "application/json; charset=utf-8");
    res.setHeader("cache-control", "no-store");
    res.end(JSON.stringify({ error: "Error interno al procesar la solicitud." }));
  }
};
