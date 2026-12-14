const { json, getUser, supabaseRequest, handleError, options } = require("./_shared/http.cjs");

exports.handler = async (event) => {
  const preflight = options(event);
  if (preflight) return preflight;
  if (event.httpMethod !== "GET") return json(405, { error: "Método no permitido." });
  try {
    const context = await getUser(event);
    const id = String(event.queryStringParameters?.id || "");
    if (!/^[0-9a-f-]{36}$/i.test(id)) return json(400, { error: "Identificador de proyecto no válido." });
    const rows = await supabaseRequest(context, "projects?id=eq." + encodeURIComponent(id) + "&select=id,workspace_id,name,slug,status,data,published_at,updated_at&limit=1");
    if (!rows?.length) return json(404, { error: "No se encontró el proyecto o no tienes permisos." });
    return json(200, { project: rows[0] });
  } catch (error) {
    return handleError(error);
  }
};
