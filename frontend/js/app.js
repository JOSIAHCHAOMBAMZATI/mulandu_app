const $ = (selector) => document.querySelector(selector);
const authView = $("#auth-view");
const appView = $("#app-view");
const authForm = $("#auth-form");
const caseForm = $("#case-form");
let authMode = "login";
let cases = [];
let editingId = null;
let currentUser = null;

function getToken() { return sessionStorage.getItem("mulandu_token"); }
function setMessage(selector, message, success = false) {
  const el = $(selector);
  el.textContent = message || "";
  el.classList.toggle("success", Boolean(success));
}
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}
async function api(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (getToken()) headers.Authorization = `Bearer ${getToken()}`;
  const response = await fetch(path, { ...options, headers });
  if (response.status === 204) return null;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && getToken()) logout(false);
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data;
}
function setAuthMode(mode) {
  authMode = mode;
  const registering = mode === "register";
  $("#login-tab").classList.toggle("active", !registering);
  $("#register-tab").classList.toggle("active", registering);
  $("#login-tab").setAttribute("aria-selected", String(!registering));
  $("#register-tab").setAttribute("aria-selected", String(registering));
  $("#name-field").classList.toggle("hidden", !registering);
  $("#full-name").required = registering;
  $("#password").autocomplete = registering ? "new-password" : "current-password";
  $("#auth-title").textContent = registering ? "Create your account" : "Welcome back";
  $("#auth-subtitle").textContent = registering ? "Register to access your case workspace." : "Sign in to continue to your workspace.";
  $("#auth-submit").textContent = registering ? "Create account" : "Sign in";
  setMessage("#auth-message", "");
}
function showWorkspace(user) {
  currentUser = user;
  authView.classList.add("hidden");
  appView.classList.remove("hidden");
  $("#welcome-text").textContent = `Signed in as ${user.full_name || user.email} · ${user.role || "user"}`;
  loadCases();
}
function logout(showNotice = true) {
  sessionStorage.removeItem("mulandu_token");
  currentUser = null;
  cases = [];
  appView.classList.add("hidden");
  authView.classList.remove("hidden");
  resetCaseForm();
  if (showNotice) setMessage("#auth-message", "You have signed out.", true);
}
async function loadCases() {
  $("#cases-list").innerHTML = '<div class="empty-state">Loading your cases…</div>';
  try {
    const data = await api("/api/cases");
    cases = data.cases || [];
    renderCases();
  } catch (error) {
    $("#cases-list").innerHTML = '<div class="empty-state">Unable to load cases. Please sign in again.</div>';
    setMessage("#case-message", error.message);
  }
}
function renderCases() {
  const open = cases.filter(item => item.status === "open").length;
  const pending = cases.filter(item => item.status === "pending").length;
  const closed = cases.filter(item => item.status === "closed").length;
  $("#total-count").textContent = cases.length;
  $("#open-count").textContent = open;
  $("#pending-count").textContent = pending;
  $("#closed-count").textContent = closed;
  $("#case-count-label").textContent = `${cases.length} record${cases.length === 1 ? "" : "s"}`;
  const query = $("#case-search").value.trim().toLowerCase();
  const filtered = cases.filter(item => [item.title,item.case_type,item.court,item.status].some(value => String(value || "").toLowerCase().includes(query)));
  if (!filtered.length) {
    $("#cases-list").innerHTML = `<div class="empty-state">${cases.length ? "No cases match your search." : "No cases have been added yet. Use the form to register your first case."}</div>`;
    return;
  }
  $("#cases-list").innerHTML = filtered.map(item => `
    <article class="case-item">
      <div class="case-top"><div><h3 class="case-title">${escapeHtml(item.title)}</h3><div class="case-meta">${escapeHtml(item.case_type)} · ${escapeHtml(item.court)}<br>Filed: ${escapeHtml(String(item.filing_date || "").slice(0,10) || "Not recorded")}</div></div><span class="status ${escapeHtml(item.status)}">${escapeHtml(item.status)}</span></div>
      ${item.description ? `<p class="case-description">${escapeHtml(item.description)}</p>` : ""}
      <div class="case-actions"><button class="text-button" type="button" data-edit="${escapeHtml(item.case_id)}">Edit</button><button class="text-button danger" type="button" data-delete="${escapeHtml(item.case_id)}">Delete</button></div>
    </article>`).join("");
}
function resetCaseForm() {
  caseForm.reset();
  editingId = null;
  $("#case-form-title").textContent = "Add a case";
  $("#save-case").textContent = "Save case";
  $("#cancel-edit").classList.add("hidden");
  setMessage("#case-message", "");
}
async function handleAuth(event) {
  event.preventDefault();
  setMessage("#auth-message", "");
  const button = $("#auth-submit");
  button.disabled = true;
  const body = { email: $("#email").value.trim(), password: $("#password").value };
  if (authMode === "register") body.full_name = $("#full-name").value.trim();
  try {
    const data = await api(authMode === "register" ? "/api/auth/register" : "/api/auth/login", { method: "POST", body: JSON.stringify(body) });
    sessionStorage.setItem("mulandu_token", data.token);
    authForm.reset();
    showWorkspace(data.user);
  } catch (error) {
    setMessage("#auth-message", error.message);
  } finally { button.disabled = false; }
}
async function handleCaseSave(event) {
  event.preventDefault();
  setMessage("#case-message", "");
  const button = $("#save-case");
  button.disabled = true;
  const body = {
    title: $("#case-title").value.trim(),
    case_type: $("#case-type").value.trim(),
    court: $("#court").value.trim(),
    filing_date: $("#filing-date").value || null,
    description: $("#description").value.trim() || null
  };
  try {
    if (editingId) await api(`/api/cases/${encodeURIComponent(editingId)}`, { method: "PATCH", body: JSON.stringify(body) });
    else await api("/api/cases", { method: "POST", body: JSON.stringify(body) });
    resetCaseForm();
    await loadCases();
    setMessage("#case-message", "Case saved successfully.", true);
  } catch (error) { setMessage("#case-message", error.message); }
  finally { button.disabled = false; }
}
function startEdit(id) {
  const item = cases.find(record => record.case_id === id);
  if (!item) return;
  editingId = id;
  $("#case-title").value = item.title || "";
  $("#case-type").value = item.case_type || "";
  $("#court").value = item.court || "";
  $("#filing-date").value = String(item.filing_date || "").slice(0,10);
  $("#description").value = item.description || "";
  $("#case-form-title").textContent = "Edit case";
  $("#save-case").textContent = "Update case";
  $("#cancel-edit").classList.remove("hidden");
  $("#case-title").focus();
}
async function deleteCase(id) {
  const item = cases.find(record => record.case_id === id);
  if (!item || !window.confirm(`Delete "${item.title}"? This cannot be undone.`)) return;
  try {
    await api(`/api/cases/${encodeURIComponent(id)}`, { method: "DELETE" });
    if (editingId === id) resetCaseForm();
    await loadCases();
  } catch (error) { setMessage("#case-message", error.message); }
}
$("#login-tab").addEventListener("click", () => setAuthMode("login"));
$("#register-tab").addEventListener("click", () => setAuthMode("register"));
authForm.addEventListener("submit", handleAuth);
caseForm.addEventListener("submit", handleCaseSave);
$("#logout-button").addEventListener("click", () => logout());
$("#cancel-edit").addEventListener("click", resetCaseForm);
$("#case-search").addEventListener("input", renderCases);
$("#cases-list").addEventListener("click", event => {
  const edit = event.target.closest("[data-edit]");
  const remove = event.target.closest("[data-delete]");
  if (edit) startEdit(edit.dataset.edit);
  if (remove) deleteCase(remove.dataset.delete);
});

async function restoreSession() {
  if (!getToken()) return;
  try {
    const data = await api("/api/auth/me");
    showWorkspace(data.user);
  } catch {
    sessionStorage.removeItem("mulandu_token");
  }
}
setAuthMode("login");
restoreSession();
