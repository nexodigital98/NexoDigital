const { json, methodNotAllowed, parseBody, getUser, supabaseRequest, handleError, options } = require("./_shared/http.cjs");
const { cleanText, slugify } = require("./_shared/validation.cjs");

exports.handler = async (event) => {
  const preflight = options(event);
  if (preflight) return preflight;
  try {
    const context = await getUser(event);
    if (event.httpMethod === "GET") {
      const rows = await supabaseRequest(context, "workspaces?select=id,name,slug,created_at&order=created_at.asc");
      return json(200, { workspaces: rows || [] });
    }
    if (event.httpMethod === "POST") {
      const body = parseBody(event);
      const name = cleanText(body.name, 80);
      if (!name) return json(400, { error: "Escribe el nombre del espacio de trabajo." });
      const baseSlug = slugify(name) || "espacio";
      const slug = baseSlug + "-" + context.user.id.slice(0, 6);
      const rows = await supabaseRequest(context, "workspaces?select=id,name,slug,created_at", {
        method: "POST",
        prefer: "return=representation",
        body: { name, slug, created_by: context.user.id }
      });
      return json(201, { workspace: rows?.[0] || null });
    }
    return methodNotAllowed(["GET", "POST", "OPTIONS"]);
  } catch (error) {
    return handleError(error);
  }
};
