const { resolveTxt } = require("node:dns/promises");
const { json, methodNotAllowed, parseBody, getUser, supabaseRequest, supabaseAdminRequest, handleError, options } = require("./_shared/http.cjs");
const { cleanText, validDomain } = require("./_shared/validation.cjs");

exports.handler = async (event) => {
  const preflight = options(event);
  if (preflight) return preflight;
  if (event.httpMethod !== "POST") return methodNotAllowed(["POST", "OPTIONS"]);
  try {
    const context = await getUser(event);
    const body = parseBody(event);
    const domainId = cleanText(body.domainId, 80);
    if (!/^[0-9a-f-]{36}$/i.test(domainId)) return json(400, { error: "Identificador de dominio no válido." });

    const rows = await supabaseRequest(context, "custom_domains?id=eq." + encodeURIComponent(domainId) + "&select=id,workspace_id,domain,verification_token,status&limit=1");
    if (!rows?.length) return json(404, { error: "No se encontró el dominio o no tienes permisos para verlo." });
    const domain = rows[0];
    if (!validDomain(domain.domain)) return json(400, { error: "El dominio almacenado no tiene un formato válido." });
    const membership = await supabaseRequest(context, "workspace_members?workspace_id=eq." + encodeURIComponent(domain.workspace_id) + "&user_id=eq." + encodeURIComponent(context.user.id) + "&select=role&limit=1");
    if (!membership?.length || !["owner", "admin"].includes(membership[0].role)) return json(403, { error: "Solo el propietario o un administrador puede verificar dominios." });
    if (domain.status === "verifying" || domain.status === "active") {
      return json(200, { verified: true, status: domain.status, note: "La propiedad DNS ya está verificada. Falta completar la asociación del proveedor y HTTPS si aún no se ha hecho." });
    }

    const recordName = "_nexo-verify." + domain.domain;
    const expected = "nexodigital-verification=" + domain.verification_token;
    let records;
    try {
      records = await resolveTxt(recordName);
    } catch (error) {
      if (["ENODATA", "ENOTFOUND", "ESERVFAIL", "ETIMEOUT"].includes(error.code)) {
        return json(409, { verified: false, status: "pending_dns", error: "Todavía no encontramos el registro TXT. Comprueba el nombre, el valor y la propagación DNS." });
      }
      throw error;
    }
    const values = (records || []).map(chunks => chunks.join(""));
    if (!values.includes(expected)) {
      return json(409, { verified: false, status: "pending_dns", error: "El registro TXT existe, pero su valor no coincide con el token de verificación de este dominio." });
    }

    const verified = await supabaseAdminRequest("rpc/nexo_mark_domain_dns_verified", {
      method: "POST",
      body: { p_domain_id: domain.id, p_actor_id: context.user.id }
    });
    return json(200, {
      verified: true,
      domain: verified,
      note: "Propiedad DNS verificada. El siguiente paso es añadir el dominio a tu proyecto de Vercel, configurar los registros DNS que indique Vercel y esperar el certificado HTTPS."
    });
  } catch (error) {
    return handleError(error);
  }
};
