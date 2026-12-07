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
    if (!/^[0-9a-f-]{36}$/i.test(projectId)) return json(400, { error: "Identificador de proyecto no válido." });
    const isPublished = body.published === true;
    let slug = null;
    let canonicalUrl = null;
    if (isPublished) {
      slug = slugify(body.slug || body.name || "");
      if (!validSlug(slug)) return json(400, { error: "El enlace debe contener entre 3 y 48 caracteres: letras, números y guiones." });
      const base = String(process.env.PUBLIC_SITE_URL || "").replace(/\/+$/, "");
      if (!base || !/^https:\/\//i.test(base)) return json(503, { error: "Configura PUBLIC_SITE_URL en Netlify antes de publicar." });
      canonicalUrl = base + "/p/" + slug;
    }
    const project = await supabaseRequest(context, "rpc/nexo_publish_project", {
      method: "POST",
      body: { p_project_id: projectId, p_published: isPublished, p_slug: slug, p_public_url: canonicalUrl }
    });
    if (!project?.id) return json(404, { error: "No se encontró el proyecto o no tienes permisos para publicarlo." });
    return json(200, {
      project,
      publicUrl: isPublished ? "/p/" + project.slug : null,
      canonicalUrl: isPublished ? project.publicUrl : null
    });
  } catch (error) {
    return handleError(error);
  }
};
