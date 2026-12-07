const { json, methodNotAllowed, getUser, supabaseRequest, handleError, options } = require("./_shared/http.cjs");
const { cleanText } = require("./_shared/validation.cjs");

exports.handler = async (event) => {
  const preflight = options(event);
  if (preflight) return preflight;
  if (event.httpMethod !== "GET") return methodNotAllowed(["GET", "OPTIONS"]);
  try {
    const context = await getUser(event);
    const workspaceId = cleanText(event.queryStringParameters?.workspace_id, 80);
    if (!/^[0-9a-f-]{36}$/i.test(workspaceId)) return json(400, { error: "Espacio de trabajo no válido." });

    const membership = await supabaseRequest(context, "workspace_members?workspace_id=eq." + encodeURIComponent(workspaceId) + "&user_id=eq." + encodeURIComponent(context.user.id) + "&select=role&limit=1");
    if (!membership?.length || !["owner", "admin"].includes(membership[0].role)) return json(403, { error: "Solo el propietario o un administrador puede exportar este espacio." });

    const [workspaces, projects, members, domains, subscriptions] = await Promise.all([
      supabaseRequest(context, "workspaces?id=eq." + encodeURIComponent(workspaceId) + "&select=id,name,slug,created_at&limit=1"),
      supabaseRequest(context, "projects?workspace_id=eq." + encodeURIComponent(workspaceId) + "&select=id,name,slug,status,data,published_at,created_at,updated_at&order=created_at.asc"),
      supabaseRequest(context, "workspace_members?workspace_id=eq." + encodeURIComponent(workspaceId) + "&select=user_id,user_email,role,created_at&order=created_at.asc"),
      supabaseRequest(context, "custom_domains?workspace_id=eq." + encodeURIComponent(workspaceId) + "&select=domain,status,dns_target,created_at,verified_at&order=created_at.asc"),
      supabaseRequest(context, "workspace_subscriptions?workspace_id=eq." + encodeURIComponent(workspaceId) + "&select=plan_key,status,current_period_start,current_period_end&limit=1")
    ]);
    if (!workspaces?.length) return json(404, { error: "No se encontró el espacio de trabajo." });
    const exportedAt = new Date().toISOString();
    return json(200, {
      schema: "nexodigital-workspace-export-v1",
      exportedAt,
      workspace: workspaces[0],
      subscription: subscriptions?.[0] || null,
      projects: projects || [],
      members: members || [],
      domains: domains || []
    }, {
      "content-disposition": 'attachment; filename="nexodigital-workspace-' + workspaceId + '.json"'
    });
  } catch (error) {
    return handleError(error);
  }
};
