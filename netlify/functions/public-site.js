const { json, config, supabaseRequest, handleError, options } = require("./_shared/http.cjs");
const { validSlug } = require("./_shared/validation.cjs");

exports.handler = async (event) => {
  const preflight = options(event);
  if (preflight) return preflight;
  if (event.httpMethod !== "GET") return json(405, { error: "Método no permitido." });
  try {
    const slug = String(event.queryStringParameters?.slug || "").trim().toLowerCase();
    if (!validSlug(slug)) return json(404, { error: "No se encontró esta página." });
    const cfg = config();
    const project = await supabaseRequest({ ...cfg, token: cfg.anonKey }, "rpc/nexo_get_published_site", {
      method: "POST",
      body: { p_slug: slug }
    });
    if (!project?.id) return json(404, { error: "Esta página no existe o no está publicada." });
    return json(200, { project }, { "cache-control": "public, max-age=60, stale-while-revalidate=300" });
  } catch (error) {
    return handleError(error);
  }
};
