const { json, methodNotAllowed, parseBody, getUser, supabaseRequest, handleError, options } = require("./_shared/http.cjs");
const { cleanText, validDomain } = require("./_shared/validation.cjs");

exports.handler = async (event) => {
  const preflight = options(event);
  if (preflight) return preflight;
  try {
    const context = await getUser(event);
    if (event.httpMethod === "GET") {
      const workspaceId = cleanText(event.queryStringParameters?.workspace_id, 80);
      if (!workspaceId) return json(400, { error: "Falta el espacio de trabajo." });
      const domains = await supabaseRequest(context, "custom_domains?select=id,workspace_id,project_id,domain,status,dns_target,created_at,verified_at&workspace_id=eq." + encodeURIComponent(workspaceId) + "&order=created_at.desc");
      return json(200, { domains: domains || [] });
    }
    if (event.httpMethod === "POST") {
      const body = parseBody(event);
      const domain = cleanText(body.domain, 253).toLowerCase().replace(/\.$/, "");
      const workspaceId = cleanText(body.workspaceId, 80);
      const projectId = cleanText(body.projectId, 80);
      if (!validDomain(domain)) return json(400, { error: "Escribe un dominio válido, por ejemplo www.tunegocio.com." });
      if (!workspaceId || !projectId) return json(400, { error: "Selecciona el espacio y proyecto." });
      const rows = await supabaseRequest(context, "custom_domains?select=id,domain,status,dns_target,created_at", {
        method: "POST",
        prefer: "return=representation",
        body: {
          workspace_id: workspaceId,
          project_id: projectId,
          domain,
          status: "awaiting_provider_setup",
          dns_target: process.env.NETLIFY_DOMAIN_TARGET || null
        }
      });
      return json(201, {
        domain: rows?.[0] || null,
        note: process.env.NETLIFY_DOMAIN_TARGET
          ? "Registra el CNAME indicado en tu proveedor y completa la asociación del dominio en Netlify."
          : "Dominio registrado. Falta elegir/configurar el destino DNS y asociarlo al sitio desde el panel de Netlify."
      });
    }
    return methodNotAllowed(["GET", "POST", "OPTIONS"]);
  } catch (error) {
    return handleError(error);
  }
};
