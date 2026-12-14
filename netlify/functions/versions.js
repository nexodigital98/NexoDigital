const { json, methodNotAllowed, parseBody, getUser, supabaseRequest, handleError, options } = require("./_shared/http.cjs");
const { cleanText } = require("./_shared/validation.cjs");

exports.handler = async (event) => {
  const preflight = options(event);
  if (preflight) return preflight;
  try {
    const context = await getUser(event);
    if (event.httpMethod === "GET") {
      const projectId = cleanText(event.queryStringParameters?.project_id, 80);
      if (!projectId) return json(400, { error: "Falta el proyecto." });
      const query = new URLSearchParams({
        select: "id,project_id,version,note,created_at",
        project_id: "eq." + projectId,
        order: "version.desc",
        limit: "30"
      });
      const versions = await supabaseRequest(context, "project_versions?" + query.toString());
      return json(200, { versions: versions || [] });
    }
    if (event.httpMethod === "POST") {
      const body = parseBody(event);
      const versionId = cleanText(body.versionId, 80);
      if (!versionId) return json(400, { error: "Selecciona una versión." });
      const versionRows = await supabaseRequest(context, "project_versions?id=eq." + encodeURIComponent(versionId) + "&select=project_id,data&limit=1");
      if (!versionRows?.length) return json(404, { error: "No se encontró esa versión o no tienes permisos." });
      const rows = await supabaseRequest(context, "projects?id=eq." + encodeURIComponent(versionRows[0].project_id) + "&select=id,name,updated_at", {
        method: "PATCH",
        prefer: "return=representation",
        body: { data: versionRows[0].data, updated_at: new Date().toISOString() }
      });
      if (!rows?.length) return json(404, { error: "No se pudo restaurar la versión." });
      return json(200, { project: rows[0], restored: true });
    }
    return methodNotAllowed(["GET", "POST", "OPTIONS"]);
  } catch (error) {
    return handleError(error);
  }
};
