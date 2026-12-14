const EVENT_TYPES = new Set(["page_view", "whatsapp_click", "phone_click", "email_click", "social_click", "cta_click"]);

function cleanText(value, max = 120) {
  return typeof value === "string" ? value.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, max) : "";
}

function slugify(value) {
  return cleanText(value, 120).normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48);
}

function validSlug(value) {
  return typeof value === "string" && /^[a-z0-9](?:[a-z0-9-]{1,46}[a-z0-9])$/.test(value);
}

function validDomain(value) {
  if (typeof value !== "string") return false;
  const domain = value.trim().toLowerCase().replace(/\.$/, "");
  if (domain.length > 240 || domain.includes("://") || domain.includes("/") || domain.includes("@")) return false;
  if (!domain.includes(".") || domain === "localhost") return false;
  const labels = domain.split(".");
  const tld = labels.at(-1);
  const reservedTlds = new Set(["local", "internal", "localhost", "test", "invalid", "example", "arpa"]);
  return labels.every(label => label.length > 0 && label.length <= 63 &&
    /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label)) &&
    /^(?:[a-z]{2,63}|xn--[a-z0-9-]{2,59})$/.test(tld) &&
    !reservedTlds.has(tld) && !/^\d{1,3}(?:\.\d{1,3}){3}$/.test(domain);
}

function validateProjectPayload(profile) {
  if (!profile || typeof profile !== "object" || Array.isArray(profile)) return "El proyecto no tiene un formato válido.";
  const json = JSON.stringify(profile);
  if (Buffer.byteLength(json, "utf8") > 4_500_000) return "El proyecto supera el límite de 4.5 MB para sincronización. Reduce o comprime las imágenes.";
  if (!cleanText(profile.name, 100)) return "Añade un nombre al proyecto antes de sincronizarlo.";
  if (Array.isArray(profile.sections) && profile.sections.length > 24) return "El proyecto supera el máximo de 24 bloques.";
  if (Array.isArray(profile.gallery) && profile.gallery.length > 12) return "El proyecto supera el máximo de 12 fotografías.";
  return null;
}

function validEventType(value) {
  return EVENT_TYPES.has(value);
}

module.exports = { cleanText, slugify, validSlug, validDomain, validateProjectPayload, validEventType, EVENT_TYPES };
