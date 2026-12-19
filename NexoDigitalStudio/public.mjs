import { renderCard, renderMiniPage } from "./render.mjs";
import { normalizeProfile, TEMPLATES } from "./core.mjs";
import { toLegacyPayload } from "./legacy-publish.mjs";

const root = document.getElementById("publicSite");
const slug = new URLSearchParams(location.search).get("slug") || location.pathname.split("/").filter(Boolean).at(-1) || "";
const templateIds = new Set(TEMPLATES.filter(item => item.id !== "general").map(item => item.id));

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function showError(text) {
  const box = element("section", "error");
  box.append(element("h1", "", "Página no disponible"), element("p", "", text));
  root.replaceChildren(box);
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

function trackContactClick(href) {
  if (href.startsWith("https://wa.me/")) track("whatsapp_click", "whatsapp");
  else if (href.startsWith("tel:")) track("phone_click", "phone");
  else if (href.startsWith("mailto:")) track("email_click", "email");
  else if (/facebook|instagram|tiktok|linkedin/i.test(href)) {
    try { track("social_click", new URL(href, location.origin).hostname); } catch {}
  } else if (href.startsWith("https:")) {
    try { track("cta_click", new URL(href).hostname); } catch {}
  }
}

function renderGeneralExperience(profile) {
  const experience = element("div", "public-experience");
  const cardSection = element("section", "public-card-stage");
  const cardRoot = element("div", "public-card-root");
  renderCard(cardRoot, profile);
  const moreButton = element("button", "public-more-button", "Más información →");
  moreButton.type = "button";
  const detailsSection = element("section", "public-details-stage");
  detailsSection.hidden = true;
  const backButton = element("button", "public-back-button", "← Volver a la tarjeta");
  backButton.type = "button";
  const miniRoot = element("div", "public-miniweb-root");
  renderMiniPage(miniRoot, profile);
  cardSection.append(cardRoot, moreButton);
  detailsSection.append(backButton, miniRoot);
  moreButton.addEventListener("click", () => {
    cardSection.hidden = true;
    detailsSection.hidden = false;
    track("cta_click", "more_information");
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  backButton.addEventListener("click", () => {
    detailsSection.hidden = true;
    cardSection.hidden = false;
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  experience.addEventListener("click", event => {
    const link = event.target.closest("a");
    if (link) trackContactClick(link.getAttribute("href") || "");
  });
  experience.append(cardSection, detailsSection);
  root.replaceChildren(experience);
}

function renderSectorExperience(profile) {
  const wrapper = element("section", "sector-template-wrapper");
  const frame = element("iframe", "sector-template-frame");
  frame.title = "Tarjeta digital y mini página de " + (profile.name || "este negocio");
  frame.loading = "eager";
  frame.referrerPolicy = "strict-origin-when-cross-origin";
  frame.src = "/" + encodeURIComponent(profile.templateId) + "/index.html?nexoEmbed=1";
  const payload = toLegacyPayload(profile);

  frame.addEventListener("load", () => {
    try {
      frame.contentWindow.postMessage({ type: "nexus-preview", content: payload }, location.origin);
      const innerDocument = frame.contentDocument;
      const moreButton = innerDocument?.getElementById("btn-flip-info");
      moreButton?.addEventListener("click", () => track("cta_click", "more_information"));
      innerDocument?.addEventListener("click", event => {
        const link = event.target.closest("a");
        if (link) trackContactClick(link.getAttribute("href") || "");
      });
    } catch {
      showError("No se pudo preparar el diseño original de esta plantilla.");
    }
  });
  wrapper.append(frame);
  root.replaceChildren(wrapper);
}

(async () => {
  if (!/^[a-z0-9][a-z0-9-]{1,46}[a-z0-9]$/.test(slug)) {
    showError("El enlace no tiene un formato válido.");
    return;
  }
  try {
    const response = await fetch("/.netlify/functions/public-site?slug=" + encodeURIComponent(slug));
    const result = await response.json();
    if (!response.ok || !result.project?.data) {
      showError(result.error || "Comprueba el enlace e inténtalo de nuevo.");
      return;
    }
    const profile = normalizeProfile(result.project.data);
    document.title = (profile.name || result.project.name) + " · NexoDigital";
    const description = document.querySelector('meta[name="description"]');
    if (description) description.content = String(profile.tagline || profile.about || "Presentación profesional").slice(0, 155);
    if (templateIds.has(profile.templateId)) renderSectorExperience(profile);
    else renderGeneralExperience(profile);
    track("page_view");
  } catch {
    showError("No se pudo cargar esta presentación. Vuelve a intentarlo más tarde.");
  }
})();
