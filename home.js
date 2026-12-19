(() => {
  "use strict";
  const templates = window.NEXODIGITAL_TEMPLATES || [];
  const grid = document.getElementById("templateGrid");
  const filters = document.getElementById("categoryFilters");
  const search = document.getElementById("templateSearch");
  const count = document.getElementById("catalogResultCount");
  const empty = document.getElementById("catalogEmpty");
  const menuToggle = document.getElementById("menuToggle");
  const mainNav = document.getElementById("mainNav");

  const categories = ["Todas", ...new Set(templates.map(item => item.category))];
  let activeCategory = "Todas";

  function make(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function createCard(item) {
    const article = make("article", "template-card");
    article.dataset.category = item.category;
    const top = make("div", "template-top");
    top.append(make("span", "template-icon", item.icon));
    top.append(make("span", "template-category", item.category));
    const title = make("h3", "", item.name);
    const description = make("p", "", item.description);
    const actions = make("div", "template-actions");
    const preview = make("a", "template-preview", "Ver diseño");
    preview.href = "/" + encodeURIComponent(item.id) + "/index.html";
    preview.setAttribute("aria-label", "Ver diseño de " + item.name);
    const edit = make("a", "template-edit", "Abrir editor");
    edit.href = "/" + encodeURIComponent(item.id) + "/admin/index.html";
    edit.setAttribute("aria-label", "Abrir editor de " + item.name);
    actions.append(preview, edit);
    article.append(top, title, description, actions);
    return article;
  }

  function renderFilters() {
    filters.replaceChildren();
    categories.forEach(category => {
      const button = make("button", "filter-chip" + (category === activeCategory ? " active" : ""), category);
      button.type = "button";
      button.dataset.category = category;
      button.setAttribute("aria-pressed", String(category === activeCategory));
      button.addEventListener("click", () => {
        activeCategory = category;
        renderFilters();
        renderTemplates();
      });
      filters.append(button);
    });
  }

  function renderTemplates() {
    const query = (search.value || "").trim().toLocaleLowerCase("es");
    const filtered = templates.filter(item => {
      const categoryMatch = activeCategory === "Todas" || item.category === activeCategory;
      const haystack = [item.name, item.category, item.description, item.id].join(" ").toLocaleLowerCase("es");
      return categoryMatch && (!query || haystack.includes(query));
    });
    grid.replaceChildren();
    filtered.forEach(item => grid.append(createCard(item)));
    count.textContent = filtered.length + (filtered.length === 1 ? " plantilla disponible" : " plantillas disponibles");
    empty.hidden = filtered.length !== 0;
  }

  if (templates.length) {
    renderFilters();
    renderTemplates();
  } else {
    grid.replaceChildren(make("p", "catalog-loading", "No se pudo cargar el catálogo. Actualiza la página o visita el catálogo de diseños."));
    count.textContent = "Catálogo no disponible";
  }

  if (search) search.addEventListener("input", renderTemplates);
  if (menuToggle && mainNav) menuToggle.addEventListener("click", () => {
    const open = mainNav.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
    menuToggle.textContent = open ? "×" : "☰";
  });
  if (mainNav && menuToggle) mainNav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
    mainNav.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Abrir menú");
    menuToggle.textContent = "☰";
  }));
  document.getElementById("year").textContent = String(new Date().getFullYear());
})();
