const crypto = require("node:crypto");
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
        select: "id,email,role,expires_at,created_at,accepted_at,revoked_at",
        workspace_id: "eq." + workspaceId,
        order: "created_at.desc",
        limit: "50"
      });
      const rows = await supabaseRequest(context, "workspace_invites?" + query.toString());
      return json(200, { invites: rows || [] });
    }

    if (event.httpMethod !== "POST") return methodNotAllowed(["GET", "POST", "OPTIONS"]);
    const body = parseBody(event);
    if (body.action === "accept") {
      const token = cleanText(body.token, 200);
      if (!/^[a-f0-9]{64}$/i.test(token)) return json(400, { error: "La invitación no es válida." });
      const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
      const result = await supabaseRequest(context, "rpc/nexo_accept_workspace_invite", {
        method: "POST",
        body: { p_token_hash: tokenHash }
      });
      return json(200, { accepted: true, workspaceId: result?.workspace_id || result?.[0]?.workspace_id || result });
    }

    if (body.action === "revoke") {
      const inviteId = cleanText(body.inviteId, 80);
      if (!/^[0-9a-f-]{36}$/i.test(inviteId)) return json(400, { error: "Identificador de invitación no válido." });
      await supabaseRequest(context, "rpc/nexo_revoke_workspace_invite", {
        method: "POST",
        body: { p_invite_id: inviteId }
      });
      return json(200, { revoked: true });
    }

    const workspaceId = cleanText(body.workspaceId, 80);
    const email = cleanText(body.email, 254).toLowerCase();
    const role = cleanText(body.role, 20);
    if (!workspaceId || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json(400, { error: "Indica un correo válido y el espacio de trabajo." });
    if (!["admin", "editor", "viewer"].includes(role)) return json(400, { error: "El rol debe ser admin, editor o viewer." });
    const token = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const expiresAt = new Date(Date.now() + 7 * 86400000).toISOString();
    const rows = await supabaseRequest(context, "workspace_invites?select=id,email,role,expires_at", {
      method: "POST",
      prefer: "return=representation",
      body: { workspace_id: workspaceId, email, role, token_hash: tokenHash, invited_by: context.user.id, expires_at: expiresAt }
    });
    if (!rows?.length) return json(500, { error: "No se pudo crear la invitación." });
    const base = String(process.env.PUBLIC_SITE_URL || "").replace(/\/+$/, "");
    if (!base || !/^https:\/\//i.test(base)) {
      return json(201, { invite: rows[0], token, expiresAt, inviteUrl: null, note: "Copia el token y compártelo con la URL del panel Cloud." });
    }
    return json(201, { invite: rows[0], expiresAt, inviteUrl: base + "/NexoDigitalStudio/cloud.html?invite=" + token });
  } catch (error) {
    return handleError(error);
  }
};
