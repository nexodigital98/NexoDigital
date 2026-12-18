import { renderCard, renderMiniPage } from "./render.mjs";
import { normalizeProfile } from "./core.mjs";

const root = document.getElementById("publicSite");
const slug = new URLSearchParams(location.search).get("slug") || location.pathname.split("/").filter(Boolean).at(-1) || "";

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function showError(text) {
  const box = element("section", "error");
  const title = element("h1", "", "Página no disponible");
  const copy = element("p", "", text);
  box.append(title, copy);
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

function trackContactClicks(container) {
  container.addEventListener("click", event => {
    const link = event.target.closest("a");
    if (!link) return;
    const href = link.getAttribute("href") || "";
    if (href.startsWith("https://wa.me/")) track("whatsapp_click", "whatsapp");
    else if (href.startsWith("tel:")) track("phone_click", "phone");
    else if (href.startsWith("mailto:")) track("email_click", "email");
    else if (/facebook|instagram|tiktok|linkedin/i.test(href)) {
      try { track("social_click", new URL(href, location.origin).hostname); } catch {}
    } else if (href.startsWith("https:")) {
      try { track("cta_click", new URL(href).hostname); } catch {}
    }
  });
}

function renderPublicExperience(profile) {
  const experience = element("div", "public-experience");
  const cardSection = element("section", "public-card-stage");
  const cardHeading = element("div", "public-stage-heading");
  cardHeading.append(
    element("span", "public-eyebrow", "TU PRESENTACIÓN DIGITAL"),
    element("p", "", "Una forma directa de conocer y contactar este negocio.")
  );

  const cardRoot = element("div", "public-card-root");
  renderCard(cardRoot, profile);

  const moreButton = element("button", "public-more-button", "Más información");
  moreButton.type = "button";
  moreButton.setAttribute("aria-controls", "publicDetails");
  moreButton.setAttribute("aria-expanded", "false");
  const moreArrow = element("span", "", "→");
  moreButton.append(moreArrow);
  cardSection.append(cardHeading, cardRoot, moreButton);

  const detailsSection = element("section", "public-details-stage");
  detailsSection.id = "publicDetails";
  detailsSection.hidden = true;
  const backButton = element("button", "public-back-button", "← Volver a la tarjeta");
  backButton.type = "button";
  const miniPageRoot = element("div", "public-miniweb-root");
  renderMiniPage(miniPageRoot, profile);
  detailsSection.append(backButton, miniPageRoot);

  moreButton.addEventListener("click", () => {
    cardSection.hidden = true;
    detailsSection.hidden = false;
    moreButton.setAttribute("aria-expanded", "true");
    track("cta_click", "more_information");
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  backButton.addEventListener("click", () => {
    detailsSection.hidden = true;
    cardSection.hidden = false;
    moreButton.setAttribute("aria-expanded", "false");
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  experience.append(cardSection, detailsSection);
  root.replaceChildren(experience);
  trackContactClicks(experience);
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
    renderPublicExperience(profile);
    track("page_view");
  } catch {
    showError("No se pudo cargar esta presentación. Vuelve a intentarlo más tarde.");
  }
})();
