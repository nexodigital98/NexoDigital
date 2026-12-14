const { json, methodNotAllowed, parseBody, getUser, supabaseRequest, handleError, options } = require("./_shared/http.cjs");
const { cleanText } = require("./_shared/validation.cjs");

exports.handler = async (event) => {
  const preflight = options(event);
  if (preflight) return preflight;
  try {
    const context = await getUser(event);
    if (event.httpMethod === "GET") {
      const workspaceId = cleanText(event.queryStringParameters?.workspace_id, 80);
      if (!workspaceId) return json(400, { error: "Falta el espacio de trabajo." });
      const query = new URLSearchParams({
        select: "id,user_id,user_email,role,created_at",
        workspace_id: "eq." + workspaceId,
        order: "created_at.asc"
      });
      const rows = await supabaseRequest(context, "workspace_members?" + query.toString());
      return json(200, { members: rows || [] });
    }
    if (event.httpMethod === "POST") {
      const body = parseBody(event);
      const action = cleanText(body.action, 20);
      const workspaceId = cleanText(body.workspaceId, 80);
      const userId = cleanText(body.userId, 80);
      if (!workspaceId || !/^[0-9a-f-]{36}$/i.test(userId)) return json(400, { error: "El espacio o usuario no son válidos." });
      if (action === "role") {
        const role = cleanText(body.role, 20);
        if (!["admin", "editor", "viewer"].includes(role)) return json(400, { error: "Rol no válido." });
        const result = await supabaseRequest(context, "rpc/nexo_manage_workspace_member", {
          method: "POST",
          body: { p_workspace_id: workspaceId, p_user_id: userId, p_role: role }
        });
        return json(200, { member: result });
      }
      if (action === "remove") {
        const result = await supabaseRequest(context, "rpc/nexo_remove_workspace_member", {
          method: "POST",
          body: { p_workspace_id: workspaceId, p_user_id: userId }
        });
        return json(200, { removed: true, member: result });
      }
      return json(400, { error: "Acción de equipo no válida." });
    }
    return methodNotAllowed(["GET", "POST", "OPTIONS"]);
  } catch (error) {
    return handleError(error);
  }
};
