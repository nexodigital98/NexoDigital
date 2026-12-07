import { renderMiniPage } from "./render.mjs";
import { normalizeProfile } from "./core.mjs";

const root = document.getElementById("publicSite");
const slug = new URLSearchParams(location.search).get("slug") || location.pathname.split("/").filter(Boolean).at(-1) || "";

function showError(text) {
  const box = document.createElement("section");
  box.className = "error";
  const title = document.createElement("h1"); title.textContent = "Página no disponible";
  const copy = document.createElement("p"); copy.textContent = text;
  box.append(title, copy); root.replaceChildren(box);
}
async function track(eventType, target = "") {
  try {
    await fetch("/.netlify/functions/track-event", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ slug, eventType, target, referrer: document.referrer })
    });
  } catch {}
}
(async () => {
  if (!/^[a-z0-9][a-z0-9-]{1,46}[a-z0-9]$/.test(slug)) return showError("El enlace no tiene un formato válido.");
  try {
    const response = await fetch("/.netlify/functions/public-site?slug=" + encodeURIComponent(slug));
    const result = await response.json();
    if (!response.ok || !result.project?.data) return showError(result.error || "Comprueba el enlace e inténtalo de nuevo.");
    const profile = normalizeProfile(result.project.data);
    document.title = (profile.name || result.project.name) + " · NexoDigital";
    const description = document.querySelector('meta[name="description"]');
    if (description) description.content = String(profile.tagline || profile.about || "Presentación profesional").slice(0, 155);
    renderMiniPage(root, profile);
    track("page_view");
    root.addEventListener("click", event => {
      const link = event.target.closest("a");
      if (!link) return;
      const href = link.getAttribute("href") || "";
      if (href.startsWith("https://wa.me/")) track("whatsapp_click", "whatsapp");
      else if (href.startsWith("tel:")) track("phone_click", "phone");
      else if (href.startsWith("mailto:")) track("email_click", "email");
      else if (/facebook|instagram|tiktok|linkedin/i.test(href)) track("social_click", new URL(href).hostname);
      else if (href.startsWith("https:")) track("cta_click", new URL(href).hostname);
    });
  } catch {
    showError("No se pudo cargar esta presentación. Vuelve a intentarlo más tarde.");
  }
})();
