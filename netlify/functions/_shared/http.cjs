const SUPABASE_URL = () => String(process.env.SUPABASE_URL || "").replace(/\/+$/, "");
const SUPABASE_ANON_KEY = () => String(process.env.SUPABASE_ANON_KEY || "");

function json(statusCode, payload, extraHeaders = {}) {
  return {
    statusCode,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "access-control-allow-origin": "*",
      "access-control-allow-headers": "authorization, content-type",
      "access-control-allow-methods": "GET, POST, PATCH, DELETE, OPTIONS",
      ...extraHeaders
    },
    body: payload === undefined ? "" : JSON.stringify(payload)
  };
}

function methodNotAllowed(allowed = []) {
  return json(405, { error: "Método no permitido." }, { allow: allowed.join(", ") });
}

function parseBody(event) {
  if (!event.body) return {};
  try {
    const value = JSON.parse(event.body);
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error();
    return value;
  } catch {
    const error = new Error("El cuerpo de la solicitud debe ser un objeto JSON válido.");
    error.statusCode = 400;
    throw error;
  }
}

function config() {
  const url = SUPABASE_URL();
  const anonKey = SUPABASE_ANON_KEY();
  if (!url || !anonKey) {
    const error = new Error("Falta configurar SUPABASE_URL y SUPABASE_ANON_KEY en Vercel.");
    error.statusCode = 503;
    throw error;
  }
  return { url, anonKey };
}

function bearer(event) {
  const header = event.headers?.authorization || event.headers?.Authorization || "";
  const match = String(header).match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : "";
}

async function getUser(event) {
  const token = bearer(event);
  if (!token) {
    const error = new Error("Inicia sesión para continuar.");
    error.statusCode = 401;
    throw error;
  }
  const cfg = config();
  const response = await fetch(cfg.url + "/auth/v1/user", {
    headers: { apikey: cfg.anonKey, authorization: "Bearer " + token }
  });
  if (!response.ok) {
    const error = new Error("La sesión no es válida o ha expirado. Vuelve a iniciar sesión.");
    error.statusCode = 401;
    throw error;
  }
  return { user: await response.json(), token, ...cfg };
}

async function supabaseRequest(context, path, options = {}) {
  const headers = {
    apikey: context.anonKey || config().anonKey,
    authorization: "Bearer " + (context.token || context.anonKey || config().anonKey),
    ...(options.body !== undefined ? { "content-type": "application/json" } : {}),
    ...(options.prefer ? { prefer: options.prefer } : {}),
    ...(options.headers || {})
  };
  const response = await fetch((context.url || config().url) + "/rest/v1/" + path, {
    method: options.method || "GET",
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body)
  });
  const text = await response.text();
  let data = null;
  if (text) {
    try { data = JSON.parse(text); } catch { data = { message: text.slice(0, 500) }; }
  }
  if (!response.ok) {
    const message = data?.message || data?.error_description || data?.hint || "No se pudo completar la operación en la base de datos.";
    const error = new Error(message);
    error.statusCode = response.status === 401 ? 401 : response.status === 403 ? 403 : response.status === 409 ? 409 : 400;
    throw error;
  }
  return data;
}

async function handleError(error) {
  const status = Number(error?.statusCode) || 500;
  return json(status, { error: status >= 500 ? "Error interno. Revisa la configuración del servicio." : error.message });
}

function options(event) {
  return event.httpMethod === "OPTIONS" ? json(204) : null;
}


async function supabaseAdminRequest(path, options = {}) {
  const url = SUPABASE_URL();
  const serviceRoleKey = String(process.env.SUPABASE_SERVICE_ROLE_KEY || "");
  if (!url || !serviceRoleKey) {
    const error = new Error("Falta configurar SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en el entorno seguro de Vercel.");
    error.statusCode = 503;
    throw error;
  }
  const headers = {
    apikey: serviceRoleKey,
    authorization: "Bearer " + serviceRoleKey,
    ...(options.body !== undefined ? { "content-type": "application/json" } : {}),
    ...(options.prefer ? { prefer: options.prefer } : {}),
    ...(options.headers || {})
  };
  const response = await fetch(url + "/rest/v1/" + path, {
    method: options.method || "GET",
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body)
  });
  const text = await response.text();
  let data = null;
  if (text) {
    try { data = JSON.parse(text); } catch { data = { message: text.slice(0, 500) }; }
  }
  if (!response.ok) {
    const message = data?.message || data?.error_description || data?.hint || "No se pudo completar la operación administrativa.";
    const error = new Error(message);
    error.statusCode = response.status === 401 ? 401 : response.status === 403 ? 403 : response.status === 409 ? 409 : 400;
    throw error;
  }
  return data;
}

module.exports = { json, methodNotAllowed, parseBody, config, bearer, getUser, supabaseRequest, supabaseAdminRequest, handleError, options };
