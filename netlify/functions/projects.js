const { json, methodNotAllowed, parseBody, getUser, supabaseRequest, handleError, options } = require("./_shared/http.cjs");
const { cleanText, slugify, validateProjectPayload } = require("./_shared/validation.cjs");

exports.handler = async (event) => {
  const preflight = options(event);
  if (preflight) return preflight;
  try {
    const context = await getUser(event);
    if (event.httpMethod === "GET") {
      const workspaceId = cleanText(event.queryStringParameters?.workspace_id, 80);
      if (!workspaceId) return json(400, { error: "Falta el espacio de trabajo." });
      const query = new URLSearchParams({
        select: "id,workspace_id,name,slug,status,created_at,updated_at,published_at",
        workspace_id: "eq." + workspaceId,
        order: "updated_at.desc"
      });
      const projects = await supabaseRequest(context, "projects?" + query.toString());
      return json(200, { projects: projects || [] });
    }

    if (event.httpMethod === "POST") {
      const body = parseBody(event);
      const workspaceId = cleanText(body.workspaceId, 80);
      const profile = body.profile;
      const validationError = validateProjectPayload(profile);
      if (!workspaceId) return json(400, { error: "Selecciona un espacio de trabajo." });
      if (validationError) return json(400, { error: validationError });

      const name = cleanText(profile.name, 100) || "Proyecto sin nombre";
      const cloudId = cleanText(body.cloudId, 80);
      if (cloudId) {
        const query = new URLSearchParams({ id: "eq." + cloudId, select: "id,workspace_id,name,slug,status,updated_at" });
        const rows = await supabaseRequest(context, "projects?" + query.toString(), {
          method: "PATCH",
          prefer: "return=representation",
          body: { name, data: profile, updated_at: new Date().toISOString() }
        });
        if (!rows?.length) return json(404, { error: "No se encontró el proyecto o no tienes permisos para editarlo." });
        return json(200, { project: rows[0], updated: true });
      }

      const rows = await supabaseRequest(context, "projects?select=id,workspace_id,name,slug,status,updated_at", {
        method: "POST",
        prefer: "return=representation",
        body: { workspace_id: workspaceId, created_by: context.user.id, name, data: profile, status: "draft" }
      });
      return json(201, { project: rows?.[0] || null, updated: false });
    }

    return methodNotAllowed(["GET", "POST", "OPTIONS"]);
  } catch (error) {
    return handleError(error);
  }
};
