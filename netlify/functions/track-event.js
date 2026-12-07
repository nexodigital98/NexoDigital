const { json, parseBody, config, supabaseRequest, handleError, options } = require("./_shared/http.cjs");
const { cleanText, validEventType, validSlug } = require("./_shared/validation.cjs");

exports.handler = async (event) => {
  const preflight = options(event);
  if (preflight) return preflight;
  if (event.httpMethod !== "POST") return json(405, { error: "Método no permitido." });
  try {
    const body = parseBody(event);
    const slug = cleanText(body.slug, 48).toLowerCase();
    const eventType = cleanText(body.eventType, 32);
    if (!validSlug(slug) || !validEventType(eventType)) return json(400, { error: "Evento no válido." });
    const target = cleanText(body.target, 160);
    const referrer = cleanText(body.referrer, 160);
    const cfg = config();
    await supabaseRequest({ ...cfg, token: cfg.anonKey }, "rpc/nexo_record_public_event", {
      method: "POST",
      body: { p_slug: slug, p_event_type: eventType, p_target: target || null, p_referrer: referrer || null }
    });
    return json(202, { accepted: true });
  } catch (error) {
    return handleError(error);
  }
};
