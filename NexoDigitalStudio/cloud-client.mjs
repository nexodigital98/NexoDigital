const SESSION_KEY = "nexodigital:cloud-session";
const LINK_PREFIX = "nexodigital:cloud-link:";
let cachedConfig;

async function getConfig() {
  if (cachedConfig) return cachedConfig;
  const response = await fetch("/.netlify/functions/auth-config", { cache: "no-store" });
  const data = await response.json();
  if (!response.ok || !data.enabled) throw new Error(data.error || "La nube todavía no está configurada. Revisa Supabase y las variables de Netlify.");
  cachedConfig = data;
  return data;
}
async function authRequest(path, body, method = "POST") {
  const cfg = await getConfig();
  const response = await fetch(cfg.url + "/auth/v1/" + path, { method, headers: { apikey: cfg.anonKey, "content-type": "application/json" }, body: JSON.stringify(body) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.msg || data.message || data.error_description || "No se pudo autenticar la cuenta.");
  return data;
}
function persistSession(data) {
  const session = { access_token: data.access_token, refresh_token: data.refresh_token, expires_at: data.expires_at || Math.floor(Date.now() / 1000) + Number(data.expires_in || 3600), user: data.user };
  if (session.access_token && session.refresh_token) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}
export async function signUp(email, password, workspaceName) {
  const emailRedirectTo = location.origin + "/NexoDigitalStudio/cloud.html";
  const data = await authRequest("signup?redirect_to=" + encodeURIComponent(emailRedirectTo), { email, password, data: { workspace_name: workspaceName } });
  if (data.access_token) persistSession(data);
  return data;
}
export async function signIn(email, password) {
  return persistSession(await authRequest("token?grant_type=password", { email, password }));
}
export async function sendPasswordReset(email) {
  const redirectTo = location.origin + "/NexoDigitalStudio/cloud.html";
  return authRequest("recover?redirect_to=" + encodeURIComponent(redirectTo), { email });
}
export async function updatePassword(password) {
  const session = await getSession();
  if (!session?.access_token) throw new Error("El enlace de recuperación ha caducado. Solicita uno nuevo.");
  const cfg = await getConfig();
  const response = await fetch(cfg.url + "/auth/v1/user", { method: "PUT", headers: { apikey: cfg.anonKey, authorization: "Bearer " + session.access_token, "content-type": "application/json" }, body: JSON.stringify({ password }) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || data.msg || "No se pudo cambiar la contraseña.");
  return data;
}
export async function signOut() {
  const raw = localStorage.getItem(SESSION_KEY);
  localStorage.removeItem(SESSION_KEY);
  if (!raw) return;
  try {
    const session = JSON.parse(raw), cfg = await getConfig();
    await fetch(cfg.url + "/auth/v1/logout", { method: "POST", headers: { apikey: cfg.anonKey, authorization: "Bearer " + session.access_token } });
  } catch {}
}
export async function getSession() {
  const hash = new URLSearchParams(location.hash.replace(/^#/, ""));
  const hashAccess = hash.get("access_token"), hashRefresh = hash.get("refresh_token");
  if (hashAccess && hashRefresh) {
    const cfg = await getConfig();
    const userResponse = await fetch(cfg.url + "/auth/v1/user", { headers: { apikey: cfg.anonKey, authorization: "Bearer " + hashAccess } });
    const user = userResponse.ok ? await userResponse.json() : null;
    const fromHash = { access_token: hashAccess, refresh_token: hashRefresh, expires_at: Math.floor(Date.now() / 1000) + Number(hash.get("expires_in") || 3600), user };
    localStorage.setItem(SESSION_KEY, JSON.stringify(fromHash));
    if (hash.get("type") === "recovery") sessionStorage.setItem("nexo:password-recovery", "1");
    history.replaceState({}, "", location.pathname + location.search);
  }
  let session;
  try { session = JSON.parse(localStorage.getItem(SESSION_KEY) || "null"); } catch { session = null; }
  if (!session?.access_token || !session?.refresh_token) return null;
  if (Number(session.expires_at) > Math.floor(Date.now() / 1000) + 60) return session;
  try { return persistSession(await authRequest("token?grant_type=refresh_token", { refresh_token: session.refresh_token })); }
  catch { localStorage.removeItem(SESSION_KEY); return null; }
}
export async function api(path, { method = "GET", body } = {}) {
  const session = await getSession();
  if (!session) throw new Error("Tu sesión expiró. Inicia sesión nuevamente.");
  const response = await fetch("/.netlify/functions/" + path, { method, headers: { authorization: "Bearer " + session.access_token, ...(body !== undefined ? { "content-type": "application/json" } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || data.message || "No se pudo completar la operación.");
  return data;
}
export async function listWorkspaces() { return (await api("workspaces")).workspaces || []; }
export async function createWorkspace(name) { return (await api("workspaces", { method: "POST", body: { name } })).workspace; }
export async function listProjects(workspaceId) { return (await api("projects?workspace_id=" + encodeURIComponent(workspaceId))).projects || []; }
export async function loadCloudProject(id) { return (await api("project?id=" + encodeURIComponent(id))).project; }
export function rememberCloudProject(localId, projectId, workspaceId, assetMap = {}) {
  localStorage.setItem(LINK_PREFIX + localId, JSON.stringify({ projectId, workspaceId, assetMap }));
}
async function digest(value) {
  const bytes = new TextEncoder().encode(value);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(hash)].map(x => x.toString(16).padStart(2, "0")).join("");
}
async function uploadInlineImage(dataUrl, workspaceId) {
  const match = String(dataUrl).match(/^data:(image\/(?:png|jpeg|webp));base64,([a-z0-9+/=]+)$/i);
  if (!match) throw new Error("Formato de imagen no compatible con el almacenamiento cloud.");
  const result = await api("upload-asset", { method: "POST", body: { workspaceId, mime: match[1].toLowerCase(), base64: match[2] } });
  return result.publicUrl;
}
async function prepareCloudProfile(profile, workspaceId, savedMap = {}) {
  const output = JSON.parse(JSON.stringify(profile));
  const assetMap = { ...savedMap };
  const upload = async source => {
    if (!source || !String(source).startsWith("data:image/")) return source;
    const hash = await digest(source);
    if (assetMap[hash]) return assetMap[hash];
    const url = await uploadInlineImage(source, workspaceId);
    assetMap[hash] = url;
    return url;
  };
  output.logo = await upload(output.logo);
  output.cover = await upload(output.cover);
  for (const item of output.gallery || []) item.src = await upload(item.src);
  return { profile: output, assetMap };
}
export async function saveCloudProject(profile, workspaceId) {
  const key = LINK_PREFIX + profile.id;
  let link = null;
  try { link = JSON.parse(localStorage.getItem(key) || "null"); } catch {}
  let targetWorkspace = workspaceId || link?.workspaceId;
  if (!targetWorkspace) {
    const available = await listWorkspaces();
    targetWorkspace = available[0]?.id;
    if (!targetWorkspace) targetWorkspace = (await createWorkspace("Mi espacio NexoDigital"))?.id;
  }
  if (!targetWorkspace) throw new Error("No se pudo encontrar o crear el espacio de trabajo.");
  const prepared = await prepareCloudProfile(profile, targetWorkspace, link?.assetMap || {});
  const result = await api("projects", { method: "POST", body: { workspaceId: targetWorkspace, cloudId: link?.projectId, profile: prepared.profile } });
  const item = result.project;
  if (!item?.id) throw new Error("La nube no devolvió el identificador del proyecto.");
  rememberCloudProject(profile.id, item.id, item.workspace_id || targetWorkspace, prepared.assetMap);
  return item;
}
export async function publishProject(projectId, published, slug) { return api("publish", { method: "POST", body: { projectId, published, slug } }); }
export async function getAnalytics(workspaceId, days = 30) { return api("analytics?workspace_id=" + encodeURIComponent(workspaceId) + "&days=" + days); }
export async function listDomains(workspaceId) {
  const result = await api("domains?workspace_id=" + encodeURIComponent(workspaceId));
  return (result.domains || []).map(domain => ({ ...domain, dns_target: domain.dns_target || result.dnsTarget || null }));
}
export async function addDomain(workspaceId, projectId, domain) { return api("domains", { method: "POST", body: { workspaceId, projectId, domain } }); }
export async function inviteMember(workspaceId, email, role) { return api("invites", { method: "POST", body: { workspaceId, email, role } }); }
export async function acceptInvite(token) { return api("invites", { method: "POST", body: { action: "accept", token } }); }
export async function listVersions(projectId) { return (await api("versions?project_id=" + encodeURIComponent(projectId))).versions || []; }
export async function restoreVersion(versionId) { return api("versions", { method: "POST", body: { versionId } }); }

export async function listMembers(workspaceId) {
  return (await api("members?workspace_id=" + encodeURIComponent(workspaceId))).members || [];
}
export async function manageMember(workspaceId, userId, role) {
  return api("members", { method: "POST", body: { action: "role", workspaceId, userId, role } });
}
export async function removeMember(workspaceId, userId) {
  return api("members", { method: "POST", body: { action: "remove", workspaceId, userId } });
}
export async function listInvites(workspaceId) {
  return (await api("invites?workspace_id=" + encodeURIComponent(workspaceId))).invites || [];
}
export async function revokeInvite(inviteId) {
  return api("invites", { method: "POST", body: { action: "revoke", inviteId } });
}
export async function verifyDomain(domainId) {
  return api("verify-domain", { method: "POST", body: { domainId } });
}

export async function exportWorkspace(workspaceId) {
  return api("export-workspace?workspace_id=" + encodeURIComponent(workspaceId));
}
