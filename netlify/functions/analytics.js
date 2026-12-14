const { json, methodNotAllowed, getUser, supabaseRequest, handleError, options } = require("./_shared/http.cjs");

exports.handler = async (event) => {
  const preflight = options(event);
  if (preflight) return preflight;
  if (event.httpMethod !== "GET") return methodNotAllowed(["GET", "OPTIONS"]);
  try {
    const context = await getUser(event);
    const workspaceId = String(event.queryStringParameters?.workspace_id || "");
    if (!/^[0-9a-f-]{36}$/i.test(workspaceId)) return json(400, { error: "Espacio de trabajo no válido." });
    const days = Math.min(90, Math.max(1, Number(event.queryStringParameters?.days) || 30));
    const from = new Date(Date.now() - days * 86400000).toISOString();
    const query = new URLSearchParams({
      select: "event_type,created_at,project_id,projects(name,slug)",
      workspace_id: "eq." + workspaceId,
      created_at: "gte." + from,
      order: "created_at.desc",
      limit: "5000"
    });
    const events = await supabaseRequest(context, "analytics_events?" + query.toString());
    const byType = {};
    const byProject = {};
    const byDay = {};
    (events || []).forEach(item => {
      byType[item.event_type] = (byType[item.event_type] || 0) + 1;
      const projectName = item.projects?.name || "Proyecto";
      byProject[projectName] = (byProject[projectName] || 0) + 1;
      const day = String(item.created_at || "").slice(0, 10);
      byDay[day] = (byDay[day] || 0) + 1;
    });
    return json(200, { days, total: (events || []).length, byType, byProject, byDay, sampled: (events || []).length >= 5000 });
  } catch (error) {
    return handleError(error);
  }
};
