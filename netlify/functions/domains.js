const { json, methodNotAllowed, parseBody, getUser, supabaseRequest, handleError, options } = require("./_shared/http.cjs");
const { cleanText, validDomain } = require("./_shared/validation.cjs");

function dnsInstructions(domain, token) {
  return {
    type: "TXT",
    name: "_nexo-verify." + domain,
    value: "nexodigital-verification=" + token
  };
}

exports.handler = async (event) => {
  const preflight = options(event);
  if (preflight) return preflight;
  try {
    const context = await getUser(event);
    if (event.httpMethod === "GET") {
      const workspaceId = cleanText(event.queryStringParameters?.workspace_id, 80);
      if (!workspaceId) return json(400, { error: "Falta el espacio de trabajo." });
      const query = new URLSearchParams({
        select: "id,workspace_id,project_id,domain,status,dns_target,verification_token,created_at,verified_at",
        workspace_id: "eq." + workspaceId,
        order: "created_at.desc"
      });
      const rows = await supabaseRequest(context, "custom_domains?" + query.toString());
      return json(200, {
        dnsTarget: process.env.VERCEL_DOMAIN_TARGET || null,
        domains: (rows || []).map(domain => ({
          ...domain,
          dnsVerification: dnsInstructions(domain.domain, domain.verification_token)
        }))
      });
    }
    if (event.httpMethod === "POST") {
      const body = parseBody(event);
      const domain = cleanText(body.domain, 253).toLowerCase().replace(/\.$/, "");
      const workspaceId = cleanText(body.workspaceId, 80);
      const projectId = cleanText(body.projectId, 80);
      if (!validDomain(domain)) return json(400, { error: "Escribe un dominio válido, por ejemplo www.tunegocio.com." });
      if (!/^[0-9a-f-]{36}$/i.test(workspaceId) || !/^[0-9a-f-]{36}$/i.test(projectId)) return json(400, { error: "Selecciona el espacio y un proyecto válido." });
      const rows = await supabaseRequest(context, "custom_domains?select=id,workspace_id,project_id,domain,status,dns_target,verification_token,created_at", {
        method: "POST",
        prefer: "return=representation",
        body: { workspace_id: workspaceId, project_id: projectId, domain }
      });
      if (!rows?.length) return json(500, { error: "No se pudo registrar el dominio." });
      const item = rows[0];
      return json(201, {
        domain: { ...item, dns_target: process.env.NETLIFY_DOMAIN_TARGET || null, dnsVerification: dnsInstructions(item.domain, item.verification_token) },
        dnsTarget: process.env.NETLIFY_DOMAIN_TARGET || null,
        note: "Crea el registro TXT indicado y luego pulsa Verificar DNS. Después de validar la propiedad, todavía deberás añadir el dominio al proyecto de Vercel, configurar los DNS que indique Vercel y esperar su certificado HTTPS."
      });
    }
    return methodNotAllowed(["GET", "POST", "OPTIONS"]);
  } catch (error) {
    return handleError(error);
  }
};
