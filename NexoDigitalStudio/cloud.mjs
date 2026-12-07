import {
  signIn, signUp, signOut, getSession, sendPasswordReset, updatePassword, listWorkspaces, createWorkspace,
  listProjects, publishProject, getAnalytics, listDomains, addDomain,
  inviteMember, acceptInvite, listVersions, restoreVersion
} from "./cloud-client.mjs";

const $ = id => document.getElementById(id);
let mode = "login";
let workspaces = [];
let projects = [];
let activeWorkspace = "";
let pendingInvite = new URLSearchParams(location.search).get("invite") || sessionStorage.getItem("nexo:pending-invite") || "";

function message(target, text, type = "") {
  const el = $(target);
  el.textContent = text;
  el.className = "message" + (type ? " " + type : "");
}
function notice(text) {
  $("notice").textContent = text;
  $("notice").hidden = !text;
}
function setMode(next) {
  mode = next;
  $("tabLogin").classList.toggle("active", mode === "login");
  $("tabRegister").classList.toggle("active", mode === "register");
  $("workspaceNameWrap").hidden = mode !== "register";
  $("authSubmit").textContent = mode === "login" ? "Iniciar sesión" : "Crear cuenta";
  $("password").autocomplete = mode === "login" ? "current-password" : "new-password";
  message("authMessage", "");
}
function showAuthenticated(session) {
  $("authView").hidden = true;
  $("recoveryView").hidden = true;
  $("dashboard").hidden = false;
  $("signOut").hidden = false;
  $("userEmail").textContent = session.user?.email || "Cuenta autenticada";
}
function slugLabel(slug) { return slug ? location.origin + "/p/" + slug : "Sin publicar"; }
function node(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}
function addButton(parent, label, action, variant = "secondary") {
  const button = node("button", "button " + variant, label);
  button.type = "button";
  button.addEventListener("click", action);
  parent.append(button);
  return button;
}
async function loadWorkspaces(selectedId) {
  workspaces = await listWorkspaces();
  if (!workspaces.length) {
    const created = await createWorkspace("Mi espacio NexoDigital");
    if (created) workspaces = [created];
  }
  const select = $("workspaceSelect");
  select.replaceChildren();
  workspaces.forEach(item => {
    const option = node("option", "", item.name);
    option.value = item.id;
    select.append(option);
  });
  activeWorkspace = selectedId && workspaces.some(x => x.id === selectedId) ? selectedId : (workspaces[0]?.id || "");
  select.value = activeWorkspace;
  await refreshDashboard();
}
async function refreshDashboard() {
  if (!activeWorkspace) return;
  notice("");
  projects = await listProjects(activeWorkspace);
  $("statProjects").textContent = String(projects.length);
  renderProjects();
  await Promise.all([refreshAnalytics(), refreshDomains()]);
}
function renderProjects() {
  const list = $("projectList");
  const selector = $("domainProject");
  list.replaceChildren();
  selector.replaceChildren();
  projects.forEach(project => {
    const option = node("option", "", project.name);
    option.value = project.id;
    selector.append(option);
    const row = node("article", "project-row");
    const meta = node("div", "project-meta");
    const title = node("strong", "", project.name);
    const small = node("small", "", project.status === "published" ? slugLabel(project.slug) : "Borrador · actualizado " + new Date(project.updated_at).toLocaleDateString());
    const status = node("span", "status " + (project.status === "published" ? "published" : ""), project.status === "published" ? "PUBLICADO" : "BORRADOR");
    meta.append(title, small, status);
    const actions = node("div", "project-actions");
    addButton(actions, "Editar", () => { location.href = "./index.html?cloudProject=" + encodeURIComponent(project.id); });
    if (project.status === "published") {
      addButton(actions, "Ver página", () => window.open("/p/" + encodeURIComponent(project.slug), "_blank", "noopener"));
      addButton(actions, "Retirar", async () => {
        try { await publishProject(project.id, false); await refreshDashboard(); notice("La publicación fue retirada."); }
        catch (error) { notice(error.message); }
      });
    } else {
      addButton(actions, "Publicar", async () => {
        const fallback = project.name.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        const slug = prompt("Elige el identificador de la URL pública:", fallback);
        if (!slug) return;
        try { const result = await publishProject(project.id, true, slug); await refreshDashboard(); notice("Publicado: " + location.origin + result.publicUrl); }
        catch (error) { notice(error.message); }
      }, "primary");
    }
    addButton(actions, "Versiones", () => showVersions(project));
    row.append(meta, actions);
    list.append(row);
  });
  if (!projects.length) list.append(node("p", "muted", "Todavía no hay proyectos en la nube. Abre NexoDigital Studio y usa “Guardar en nube” para sincronizar tu primera tarjeta."));
}
async function showVersions(project) {
  try {
    const versions = await listVersions(project.id);
    const list = $("projectList");
    const panel = node("div", "stack-list");
    panel.append(node("strong", "", "Versiones de " + project.name));
    if (!versions.length) panel.append(node("p", "muted", "No hay versiones guardadas."));
    versions.forEach(version => {
      const row = node("div", "stack-item");
      const info = node("span", "", "Versión " + version.version + " · " + new Date(version.created_at).toLocaleString());
      addButton(row, "Restaurar", async () => {
        if (!confirm("¿Restaurar la versión " + version.version + "? Se guardará como una nueva versión.")) return;
        try { await restoreVersion(version.id); notice("Versión restaurada. Abre el proyecto en Studio para continuar."); await refreshDashboard(); }
        catch (error) { notice(error.message); }
      });
      row.prepend(info);
      panel.append(row);
    });
    list.append(panel);
  } catch (error) { notice(error.message); }
}
async function refreshAnalytics() {
  const host = $("analyticsList");
  try {
    const result = await getAnalytics(activeWorkspace, 30);
    $("statViews").textContent = String(result.byType?.page_view || 0);
    const contacts = ["whatsapp_click", "phone_click", "email_click"].reduce((sum, key) => sum + (result.byType?.[key] || 0), 0);
    $("statContacts").textContent = String(contacts);
    host.replaceChildren();
    const types = Object.entries(result.byType || {}).sort((a, b) => b[1] - a[1]);
    if (!types.length) host.append(node("p", "muted", "Sin actividad medida todavía. Publica una página y comparte su enlace."));
    const max = Math.max(1, ...types.map(item => item[1]));
    const labels = { page_view: "Visitas", whatsapp_click: "WhatsApp", phone_click: "Llamadas", email_click: "Correos", social_click: "Redes", cta_click: "Botones" };
    types.forEach(([key, count]) => {
      const row = node("div", "analytics-bar");
      row.append(node("span", "", labels[key] || key));
      const track = node("div", "bar-track"), fill = node("div", "bar-fill");
      fill.style.width = (count / max * 100) + "%";
      track.append(fill);
      row.append(track, node("strong", "", String(count)));
      host.append(row);
    });
    if (result.sampled) host.append(node("small", "fine", "Se muestran hasta 5.000 eventos del período."));
  } catch (error) {
    host.replaceChildren(node("p", "muted", error.message));
  }
}
async function refreshDomains() {
  const host = $("domainList");
  try {
    const domains = await listDomains(activeWorkspace);
    host.replaceChildren();
    if (!domains.length) host.append(node("p", "muted", "No hay solicitudes de dominio."));
    domains.forEach(domain => {
      const row = node("div", "stack-item");
      const title = node("span", "", domain.domain);
      title.append(node("small", "", "Estado: " + domain.status + (domain.dns_target ? " · CNAME: " + domain.dns_target : "")));
      row.append(title);
      host.append(row);
    });
  } catch (error) { host.replaceChildren(node("p", "muted", error.message)); }
}
async function acceptPendingInvite() {
  if (!pendingInvite) return;
  const token = pendingInvite;
  pendingInvite = "";
  sessionStorage.removeItem("nexo:pending-invite");
  try {
    const result = await acceptInvite(token);
    await loadWorkspaces(result.workspaceId);
    history.replaceState({}, "", location.pathname);
    notice("Te has unido al espacio de trabajo.");
  } catch (error) {
    notice("No se pudo aceptar la invitación: " + error.message);
  }
}
async function connect(session) {
  showAuthenticated(session);
  await loadWorkspaces();
  if (pendingInvite) await acceptPendingInvite();
}
$("tabLogin").addEventListener("click", () => setMode("login"));
$("forgotPassword").addEventListener("click", async () => {
  const email = $("email").value.trim();
  if (!email) return message("authMessage", "Escribe tu correo para enviarte el enlace de recuperación.", "error");
  try { await sendPasswordReset(email); message("authMessage", "Si el correo está registrado, recibirás un enlace para cambiar tu contraseña.", "success"); }
  catch (error) { message("authMessage", error.message, "error"); }
});
$("recoveryForm").addEventListener("submit", async event => {
  event.preventDefault();
  const password = $("newPassword").value;
  if (password.length < 8) return message("recoveryMessage", "Usa al menos 8 caracteres.", "error");
  try {
    await updatePassword(password);
    sessionStorage.removeItem("nexo:password-recovery");
    message("recoveryMessage", "Contraseña actualizada. Iniciando sesión…", "success");
    const session = await getSession();
    if (session && sessionStorage.getItem("nexo:password-recovery") === "1") {
      $("authView").hidden = true;
      $("recoveryView").hidden = false;
    } else if (session) await connect(session);
  } catch (error) { message("recoveryMessage", error.message, "error"); }
});
$("tabRegister").addEventListener("click", () => setMode("register"));
$("authForm").addEventListener("submit", async event => {
  event.preventDefault();
  const email = $("email").value.trim(), password = $("password").value;
  $("authSubmit").disabled = true;
  try {
    if (pendingInvite) sessionStorage.setItem("nexo:pending-invite", pendingInvite);
    if (mode === "login") {
      const session = await signIn(email, password);
      await connect(session);
    } else {
      const result = await signUp(email, password, $("workspaceName").value.trim());
      if (result.access_token) await connect(result);
      else message("authMessage", "Cuenta creada. Confirma tu correo y después inicia sesión; revisa también la carpeta de spam.", "success");
    }
  } catch (error) { message("authMessage", error.message, "error"); }
  finally { $("authSubmit").disabled = false; }
});
$("signOut").addEventListener("click", async () => { await signOut(); $("dashboard").hidden = true; $("authView").hidden = false; $("signOut").hidden = true; });
$("workspaceSelect").addEventListener("change", async () => { activeWorkspace = $("workspaceSelect").value; await refreshDashboard(); });
$("newWorkspace").addEventListener("click", async () => {
  const name = prompt("Nombre del nuevo espacio de trabajo:");
  if (!name?.trim()) return;
  try { const created = await createWorkspace(name.trim()); await loadWorkspaces(created.id); notice("Espacio de trabajo creado."); }
  catch (error) { notice(error.message); }
});
$("domainForm").addEventListener("submit", async event => {
  event.preventDefault();
  const projectId = $("domainProject").value;
  try { const result = await addDomain(activeWorkspace, projectId, $("domainName").value.trim()); $("domainName").value = ""; await refreshDomains(); notice(result.note); }
  catch (error) { notice(error.message); }
});
$("inviteForm").addEventListener("submit", async event => {
  event.preventDefault();
  try {
    const result = await inviteMember(activeWorkspace, $("inviteEmail").value.trim(), $("inviteRole").value);
    const output = result.inviteUrl || ("Token de invitación: " + (result.token || ""));
    message("inviteResult", output, "success");
    if (result.inviteUrl) {
      const link = node("a", "text-link", "Abrir enlace de invitación");
      link.href = result.inviteUrl; link.target = "_blank"; link.rel = "noopener noreferrer";
      $("inviteResult").append(document.createTextNode(" "), link);
    }
    $("inviteEmail").value = "";
  } catch (error) { message("inviteResult", error.message, "error"); }
});
(async () => {
  if (pendingInvite) sessionStorage.setItem("nexo:pending-invite", pendingInvite);
  try {
    const session = await getSession();
    if (session) await connect(session);
  } catch (error) { message("authMessage", error.message, "error"); }
})();
