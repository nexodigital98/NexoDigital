import {
  signIn, signUp, signOut, getSession, sendPasswordReset, updatePassword, listWorkspaces, createWorkspace,
  listProjects, publishProject, getAnalytics, listDomains, addDomain,
  inviteMember, acceptInvite, listVersions, restoreVersion, listMembers, manageMember, removeMember, listInvites, revokeInvite, verifyDomain, exportWorkspace
} from "./cloud-client.mjs";

const $ = id => document.getElementById(id);
let mode = "login";
let workspaces = [];
let projects = [];
let activeWorkspace = "";
let currentUserId = "";
let currentRole = "viewer";
let teamMembers = [];
let teamInvites = [];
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
  currentUserId = session.user?.id || "";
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
  await refreshTeam();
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
    if (currentRole !== "viewer") addButton(actions, "Editar", () => { location.href = "./index.html?cloudProject=" + encodeURIComponent(project.id); });
    if (project.status === "published") {
      addButton(actions, "Ver página", () => window.open("/p/" + encodeURIComponent(project.slug), "_blank", "noopener"));
      if (currentRole !== "viewer") addButton(actions, "Retirar", async () => {
        try { await publishProject(project.id, false); await refreshDashboard(); notice("La publicación fue retirada."); }
        catch (error) { notice(error.message); }
      });
    } else if (currentRole !== "viewer") {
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
      if (currentRole !== "viewer") addButton(row, "Restaurar", async () => {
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
      const row = node("div", "stack-item domain-item");
      const body = node("div", "domain-details");
      const title = node("strong", "", domain.domain);
      const statusText = domain.status === "pending_dns" ? "Pendiente de registro TXT" :
        domain.status === "verifying" ? "Propiedad DNS verificada · falta asociar en Vercel/HTTPS" :
        domain.status === "active" ? "Activo" : domain.status;
      body.append(title, node("small", "", "Estado: " + statusText));
      if (domain.status === "pending_dns" && domain.dnsVerification) {
        const record = node("small", "dns-record", "TXT " + domain.dnsVerification.name + " → " + domain.dnsVerification.value);
        body.append(record);
        addButton(body, "Copiar registro TXT", async () => {
          const value = domain.dnsVerification.name + " TXT " + domain.dnsVerification.value;
          try { await navigator.clipboard.writeText(value); notice("Registro TXT copiado."); }
          catch { prompt("Copia este registro TXT:", value); }
        });
        if (["owner", "admin"].includes(currentRole)) {
          addButton(body, "Verificar DNS", async () => {
            try { const result = await verifyDomain(domain.id); await refreshDomains(); notice(result.note); }
            catch (error) { notice(error.message); }
          }, "primary");
        }
      }
      if (domain.status === "verifying") {
        body.append(node("small", "", "Añade el dominio a tu proyecto de Vercel, configura los registros DNS indicados por Vercel y espera la validación del certificado. No se marca como activo automáticamente."));
      }
      if (domain.dns_target) body.append(node("small", "", "CNAME destino: " + domain.dns_target));
      row.append(body);
      host.append(row);
    });
  } catch (error) { host.replaceChildren(node("p", "muted", error.message)); }
}

function roleLabel(role) {
  return ({ owner: "Propietario", admin: "Administrador", editor: "Editor", viewer: "Solo lectura" })[role] || role;
}
async function refreshTeam() {
  const memberHost = $("teamMemberList");
  const inviteHost = $("inviteList");
  try {
    teamMembers = await listMembers(activeWorkspace);
    const me = teamMembers.find(member => member.user_id === currentUserId);
    currentRole = me?.role || "viewer";
    const canAdmin = ["owner", "admin"].includes(currentRole);
    $("inviteForm").hidden = !canAdmin;
    $("domainForm").hidden = !canAdmin;
    $("exportWorkspace").hidden = !canAdmin;
    const adminOption = $("inviteRole").querySelector('option[value="admin"]');
    if (adminOption) adminOption.hidden = currentRole !== "owner";
    if (currentRole !== "owner" && $("inviteRole").value === "admin") $("inviteRole").value = "editor";
    memberHost.replaceChildren();
    if (!teamMembers.length) memberHost.append(node("p", "muted", "No hay colaboradores en este espacio."));
    teamMembers.forEach(member => {
      const row = node("div", "stack-item member-item");
      const info = node("div", "member-info");
      info.append(node("strong", "", member.user_email || "Usuario " + member.user_id.slice(0, 8)));
      info.append(node("small", "", roleLabel(member.role)));
      row.append(info);
      const isMe = member.user_id === currentUserId;
      const canManageTarget = canAdmin && !isMe && member.role !== "owner" &&
        (currentRole === "owner" || ["editor", "viewer"].includes(member.role));
      if (canManageTarget) {
        const controls = node("div", "member-controls");
        const select = node("select", "member-role");
        const allowed = currentRole === "owner" ? ["admin", "editor", "viewer"] : ["editor", "viewer"];
        allowed.forEach(role => {
          const option = node("option", "", roleLabel(role));
          option.value = role;
          select.append(option);
        });
        select.value = member.role;
        addButton(controls, "Guardar rol", async () => {
          try { await manageMember(activeWorkspace, member.user_id, select.value); await refreshTeam(); notice("Permisos actualizados."); }
          catch (error) { notice(error.message); }
        });
        addButton(controls, "Retirar", async () => {
          if (!confirm("¿Retirar a " + (member.user_email || "este colaborador") + " del espacio?")) return;
          try { await removeMember(activeWorkspace, member.user_id); await refreshTeam(); notice("Colaborador retirado."); }
          catch (error) { notice(error.message); }
        }, "danger");
        controls.prepend(select);
        row.append(controls);
      }
      memberHost.append(row);
    });

    inviteHost.replaceChildren();
    if (!canAdmin) return;
    try {
      teamInvites = await listInvites(activeWorkspace);
      const active = teamInvites.filter(invite => !invite.accepted_at && !invite.revoked_at);
      if (!active.length) inviteHost.append(node("p", "muted", "No hay invitaciones pendientes."));
      active.forEach(invite => {
        const row = node("div", "stack-item invite-item");
        const expired = new Date(invite.expires_at).getTime() <= Date.now();
        const info = node("div", "member-info");
        info.append(node("strong", "", invite.email));
        info.append(node("small", "", roleLabel(invite.role) + " · " + (expired ? "Caducada" : "Vence " + new Date(invite.expires_at).toLocaleDateString())));
        row.append(info);
        addButton(row, "Revocar", async () => {
          try { await revokeInvite(invite.id); await refreshTeam(); notice("Invitación revocada."); }
          catch (error) { notice(error.message); }
        }, "danger");
        inviteHost.append(row);
      });
    } catch (error) {
      inviteHost.append(node("p", "muted", error.message));
    }
  } catch (error) {
    memberHost.replaceChildren(node("p", "muted", error.message));
    $("inviteForm").hidden = true;
    $("domainForm").hidden = true;
    $("exportWorkspace").hidden = true;
  }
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
$("exportWorkspace").addEventListener("click", async () => {
  try {
    const data = await exportWorkspace(activeWorkspace);
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob), link = node("a");
    link.href = url; link.download = "nexodigital-respaldo-" + activeWorkspace + ".json";
    document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1500);
    notice("Copia del espacio descargada.");
  } catch (error) { notice(error.message); }
});
$("domainForm").addEventListener("submit", async event => {
  event.preventDefault();
  const projectId = $("domainProject").value;
  try { const result = await addDomain(activeWorkspace, projectId, $("domainName").value.trim()); $("domainName").value = ""; await refreshDomains(); notice(result.note + " TXT: " + result.domain.dnsVerification.name + " → " + result.domain.dnsVerification.value + (result.dnsTarget ? " · CNAME destino: " + result.dnsTarget : "")); }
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
    await refreshTeam();
  } catch (error) { message("inviteResult", error.message, "error"); }
});
(async () => {
  if (pendingInvite) sessionStorage.setItem("nexo:pending-invite", pendingInvite);
  try {
    const session = await getSession();
    if (session) await connect(session);
  } catch (error) { message("authMessage", error.message, "error"); }
})();
