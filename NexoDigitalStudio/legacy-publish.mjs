const SECTION_MAP = {
  services: "sec-servicios",
  about: "sec-perfil",
  catalog: "sec-catalogo",
  testimonials: "sec-testimonios",
  hours: "sec-horarios",
  location: "sec-ubicacion",
  faq: "sec-faq",
  contact: "sec-cta"
};

function splitItem(value) {
  const parts = String(value || "").split(/\s+[—–|:]\s+/, 2);
  return { title: (parts[0] || "").trim(), description: (parts[1] || "").trim() };
}

function initials(value) {
  return String(value || "").trim().split(/\s+/).filter(Boolean).slice(0, 3).map(part => part[0]).join("").toUpperCase() || "ND";
}

export function toLegacyPayload(profile) {
  const sections = Array.isArray(profile.sections) ? profile.sections.filter(item => item && item.visible !== false) : [];
  const byType = type => sections.find(item => item.type === type);
  const services = byType("services") || byType("catalog");
  const about = byType("about");
  const faq = byType("faq");
  const location = byType("location");
  const texts = {
    card_name: profile.name || "Mi negocio",
    card_slogan: profile.role || "Presentación profesional",
    card_initials: initials(profile.name),
    empresa_nombre: profile.name || "Mi negocio",
    hero_title: profile.name || "Mi negocio",
    hero_title_highlight: profile.role || " ",
    hero_title_end: profile.tagline || " ",
    hero_desc: profile.about || profile.tagline || " ",
    btn_cta: "Contáctame",
    stat1_num: " ",
    stat1_label: " ",
    stat2_num: " ",
    stat2_label: " ",
    srv_titulo: services?.title || "Servicios",
    srv_desc: services?.text || " ",
    perfil_tag: "PRESENTACIÓN PROFESIONAL",
    perfil_titulo: about?.title || "Sobre nosotros",
    perfil1_titulo: " ",
    perfil1_desc: about?.text || profile.about || " ",
    perfil2_titulo: " ",
    perfil2_desc: " ",
    perfil3_titulo: " ",
    perfil3_desc: " ",
    about_title: about?.title || "Sobre nosotros",
    about_text: about?.text || profile.about || " ",
    ubi_titulo: location?.title || "Ubicación",
    ubi_desc: location?.text || " ",
    ubi_map_address: profile.address || " ",
    ubi_map_link: profile.address
      ? "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(profile.address)
      : " ",
    faq_titulo: faq?.title || "Preguntas frecuentes"
  };

  for (let index = 1; index <= 8; index += 1) {
    const item = services?.items?.[index - 1] ? splitItem(services.items[index - 1]) : { title: "", description: "" };
    texts["srv" + index + "_titulo"] = item.title || " ";
    texts["srv" + index + "_desc"] = item.description || " ";
    texts["serv" + index + "_name"] = item.title || " ";
    texts["serv" + index + "_desc"] = item.description || " ";
    texts["serv" + index + "_titulo"] = item.title || " ";
  }

  for (let index = 1; index <= 6; index += 1) {
    const item = faq?.items?.[index - 1] ? splitItem(faq.items[index - 1]) : { title: "", description: "" };
    texts["faq" + index + "_q"] = item.title || " ";
    texts["faq" + index + "_a"] = item.description || " ";
  }

  if (Array.isArray(about?.items)) {
    about.items.slice(0, 3).forEach((item, index) => {
      const parsed = splitItem(item);
      texts["perfil" + (index + 1) + "_titulo"] = parsed.title || " ";
      texts["perfil" + (index + 1) + "_desc"] = parsed.description || " ";
    });
  }

  if (Array.isArray(location?.items)) {
    location.items.slice(0, 4).forEach((item, index) => {
      texts["ubi_item" + (index + 1)] = item || " ";
    });
  }

  const sectionIds = [...new Set(sections.map(item => SECTION_MAP[item.type]).filter(Boolean))];
  return {
    tema: {
      color_primario: profile.color || "#0f766e",
      color_web: profile.color || "#0f766e",
      color_card: profile.color || "#0f766e"
    },
    textos: texts,
    imagenes: {
      logo: profile.logo || "",
      hero_image: profile.cover || "",
      card_bg: ""
    },
    redes: {
      whatsapp: profile.whatsapp || profile.phone || "",
      facebook: profile.facebook || "",
      instagram: profile.instagram || "",
      tiktok: profile.tiktok || "",
      linkedin: profile.linkedin || "",
      email: profile.email || ""
    },
    secciones: sectionIds
  };
}
