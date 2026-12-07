const { json, methodNotAllowed, parseBody, getUser, supabaseRequest, handleError, options } = require("./_shared/http.cjs");
const { cleanText, slugify, validSlug } = require("./_shared/validation.cjs");

exports.handler = async (event) => {
  const preflight = options(event);
  if (preflight) return preflight;
  if (event.httpMethod !== "POST") return methodNotAllowed(["POST", "OPTIONS"]);
  try {
    const context = await getUser(event);
    const body = parseBody(event);
    const projectId = cleanText(body.projectId, 80);
    if (!projectId) return json(400, { error: "Falta el proyecto." });
    const isPublished = body.published === true;
    const currentRows = await supabaseRequest(context, "projects?id=eq." + encodeURIComponent(projectId) + "&select=id,data&limit=1");
    if (!currentRows?.length) return json(404, { error: "No se encontró el proyecto o no tienes permisos." });

    let patch;
    let publicUrl = null;
    if (isPublished) {
      const slug = slugify(body.slug || body.name || "");
      if (!validSlug(slug)) return json(400, { error: "El enlace debe contener entre 3 y 48 caracteres: letras, números y guiones." });
      const host = String(event.headers?.host || event.headers?.Host || "");
      const base = String(process.env.PUBLIC_SITE_URL || (host ? "https://" + host : "")).replace(/\/+$/, "");
      if (!base || !/^https:\/\//i.test(base)) return json(503, { error: "Configura PUBLIC_SITE_URL en Netlify antes de publicar." });
      publicUrl = base + "/p/" + slug;
      const data = { ...(currentRows[0].data || {}), publicUrl };
      patch = { slug, data, status: "published", published_at: new Date().toISOString(), updated_at: new Date().toISOString() };
    } else {
      const data = { ...(currentRows[0].data || {}), publicUrl: "" };
      patch = { data, status: "draft", published_at: null, updated_at: new Date().toISOString() };
    }
    const query = new URLSearchParams({ id: "eq." + projectId, select: "id,name,slug,status,published_at,updated_at" });
    const rows = await supabaseRequest(context, "projects?" + query.toString(), {
      method: "PATCH",
      prefer: "return=representation",
      body: patch
    });
    if (!rows?.length) return json(404, { error: "No se encontró el proyecto o no tienes permisos." });
    return json(200, { project: rows[0], publicUrl: isPublished ? "/p/" + rows[0].slug : null, canonicalUrl: publicUrl });
  } catch (error) {
    return handleError(error);
  }
};
