const { json, options } = require("./_shared/http.cjs");

exports.handler = async (event) => {
  const preflight = options(event);
  if (preflight) return preflight;
  if (event.httpMethod !== "GET") return json(405, { error: "Método no permitido." });
  const url = String(process.env.SUPABASE_URL || "").replace(/\/+$/, "");
  const anonKey = String(process.env.SUPABASE_ANON_KEY || "");
  return json(200, { enabled: Boolean(url && anonKey), url: url || null, anonKey: anonKey || null });
};
