/* UATer — Application logic (SPA over IndexedDB). */

const ICONS = {
  dashboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>',
  cases: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 3h6l1 3H8l1-3Z"/><rect x="4" y="6" width="16" height="15" rx="2"/><path d="M9 12h6M9 16h6"/></svg>',
  io: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 10l5-5 5 5M12 5v11"/><path d="M4 19h16"/></svg>',
  settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9c.14.36.38.68.7.92.32.24.71.38 1.12.4H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1Z"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M20 6 9 17l-5-5"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M8 5v14M16 5v14"/></svg>',
  dash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M5 12h14"/></svg>',
  tilde: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M4 12c1.5-3 3-3 4.5 0s3 3 4.5 0 3-3 4.5 0 3 3 4.5 0"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 5v14M5 12h14"/></svg>',
  download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3v12m0 0-4-4m4 4 4-4"/><path d="M4 19h16"/></svg>',
  upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21V9m0 0-4 4m4-4 4 4"/><path d="M4 5h16"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2m2 0-.8 13.2a1.5 1.5 0 0 1-1.5 1.4H7.3a1.5 1.5 0 0 1-1.5-1.4L5 6"/></svg>',
  empty: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M9 3h6l1 3H8l1-3Z"/><rect x="4" y="6" width="16" height="15" rx="2"/><path d="M9 12h6M9 16h4"/></svg>',
};

const STATUS_LIST = ["Pass", "Fail", "Blocked", "Not Run", "N/A"];
const STATUS_ICON = { Pass: "check", Fail: "x", Blocked: "pause", "Not Run": "dash", "N/A": "tilde" };
const STATUS_CLASS = { Pass: "pass", Fail: "fail", Blocked: "blocked", "Not Run": "notrun", "N/A": "na" };
const PRIORITY_LIST = ["High", "Medium", "Low"];

const state = {
  projects: [],
  activeProjectId: null,
  cases: [],
  view: "dashboard",
  filters: { search: "", status: "", priority: "", module: "" },
  editingCase: null,
  deferredInstallPrompt: null,
};

const $app = document.getElementById("app");

function el(html) {
  const t = document.createElement("template");
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}
function icon(name) {
  return ICONS[name] || "";
}
function escapeHtml(str) {
  return String(str == null ? "" : str).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}
function fmtDate(ts) {
  if (!ts) return "—";
  const d = typeof ts === "string" ? new Date(ts) : new Date(ts);
  if (isNaN(d.getTime())) return String(ts);
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "2-digit" });
}

// ---------------- Toasts ----------------
function toast(message, type = "") {
  const stack = document.getElementById("toast-stack");
  const node = el(`<div class="toast ${type}">${escapeHtml(message)}</div>`);
  stack.appendChild(node);
  setTimeout(() => node.remove(), 3600);
}

// ---------------- Bootstrapping ----------------
async function init() {
  renderShell();
  await refreshProjects();
  wireGlobalEvents();
  setView("dashboard");
  monitorConnectivity();
  registerServiceWorker();
  watchInstallPrompt();
}

async function refreshProjects() {
  state.projects = await DB.listProjects();
  if (state.projects.length === 0) {
    const p = await DB.createProject("Sample Project", "Getting-started UAT project — rename or delete anytime.");
    state.projects = [p];
    const seedCases = [
      {
        code: "TC-001", module: "Login", title: "User can log in with valid credentials",
        precondition: "Registered account exists", steps: "1. Open login page\n2. Enter valid email & password\n3. Click Log In",
        expected: "User is redirected to the dashboard", actual: "", status: "Pass", priority: "High",
        testType: "Functional", environment: "Chrome / Staging", tester: "", executedAt: Date.now(), remarks: "",
      },
      {
        code: "TC-002", module: "Login", title: "Error shown for invalid password",
        precondition: "Registered account exists", steps: "1. Open login page\n2. Enter valid email, wrong password\n3. Click Log In",
        expected: "Inline error: \"Incorrect email or password\"", actual: "", status: "Not Run", priority: "Medium",
        testType: "Functional", environment: "Chrome / Staging", tester: "", executedAt: "", remarks: "",
      },
      {
        code: "TC-003", module: "Checkout", title: "Discount code applies correctly at checkout",
        precondition: "Cart has 1+ item, valid promo code exists", steps: "1. Add item to cart\n2. Go to checkout\n3. Enter promo code\n4. Apply",
        expected: "Order total reduced by the discount amount", actual: "Total not updated", status: "Fail", priority: "High",
        testType: "Functional", environment: "Safari / Staging", tester: "", executedAt: Date.now(), remarks: "Logged as BUG-142",
      },
    ];
    for (let i = 0; i < seedCases.length; i++) {
      seedCases[i].id = DB.uid("tc");
      seedCases[i].projectId = p.id;
      seedCases[i].seq = i + 1;
      seedCases[i].createdAt = Date.now();
      seedCases[i].updatedAt = Date.now();
    }
    await DB.bulkSaveCases(seedCases);
  }
  const savedActive = localStorage.getItem("uat_active_project");
  state.activeProjectId =
    (savedActive && state.projects.find((p) => p.id === savedActive) && savedActive) ||
    state.projects[0].id;
  await loadCases();
  renderSidebar();
}

async function loadCases() {
  state.cases = state.activeProjectId ? await DB.listCasesByProject(state.activeProjectId) : [];
}

function activeProject() {
  return state.projects.find((p) => p.id === state.activeProjectId) || null;
}

// ---------------- Shell ----------------
function renderShell() {
  $app.innerHTML = `
    <div class="app-shell">
      <aside class="sidebar">
        <div class="brand">
          <div class="brand-mark">${icon("check")}</div>
          <div>
            <div class="brand-name">UATer</div>
            <div class="brand-sub">User Acceptance tester</div>
          </div>
        </div>
        <div class="project-switch">
          <label>Active project</label>
          <select id="project-select"></select>
          <div class="project-actions">
            <button id="btn-new-project" type="button">${icon("plus")} New</button>
            <button id="btn-rename-project" type="button">Rename</button>
          </div>
        </div>
        <nav class="nav">
          <button class="nav-item" data-view="dashboard">${icon("dashboard")} Dashboard</button>
          <button class="nav-item" data-view="cases">${icon("cases")} Test Cases</button>
          <button class="nav-item" data-view="io">${icon("io")} Import / Export</button>
          <button class="nav-item" data-view="settings">${icon("settings")} Settings</button>
        </nav>
        <div class="sidebar-foot">
          <div class="status-pill-mini"><span class="dot" id="conn-dot"></span><span id="conn-label">Data stored on this device</span></div>
          <button class="nav-item hidden" id="btn-install" type="button">${icon("download")} Install app</button>
        </div>
      </aside>
      <main class="main" id="main-content"></main>
    </div>
    <div class="overlay" id="overlay"></div>
    <aside class="drawer" id="drawer"></aside>
    <div class="modal-box" id="modal-box"></div>
    <div class="toast-stack" id="toast-stack"></div>
  `;
}

function wireGlobalEvents() {
  $app.querySelectorAll(".nav-item[data-view]").forEach((btn) =>
    btn.addEventListener("click", () => setView(btn.dataset.view))
  );
  document.getElementById("project-select").addEventListener("change", async (e) => {
    state.activeProjectId = e.target.value;
    localStorage.setItem("uat_active_project", state.activeProjectId);
    await loadCases();
    renderView();
  });
  document.getElementById("btn-new-project").addEventListener("click", openNewProjectModal);
  document.getElementById("btn-rename-project").addEventListener("click", openRenameProjectModal);
  document.getElementById("overlay").addEventListener("click", () => {
    closeDrawer();
    closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeDrawer();
      closeModal();
    }
  });
}

function renderSidebar() {
  const sel = document.getElementById("project-select");
  sel.innerHTML = state.projects
    .map((p) => `<option value="${p.id}" ${p.id === state.activeProjectId ? "selected" : ""}>${escapeHtml(p.name)}</option>`)
    .join("");
  $app.querySelectorAll(".nav-item[data-view]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.view === state.view);
  });
}

function setView(view) {
  state.view = view;
  renderSidebar();
  renderView();
}

function renderView() {
  if (state.view === "dashboard") renderDashboard();
  else if (state.view === "cases") renderCasesView();
  else if (state.view === "io") renderIOView();
  else if (state.view === "settings") renderSettingsView();
}

// ---------------- Dashboard ----------------
function computeStats(cases) {
  const counts = { Pass: 0, Fail: 0, Blocked: 0, "Not Run": 0, "N/A": 0 };
  cases.forEach((c) => { counts[c.status] = (counts[c.status] || 0) + 1; });
  const total = cases.length;
  const passRate = total ? Math.round(((counts.Pass || 0) / total) * 1000) / 10 : 0;
  return { counts, total, passRate };
}

function renderDashboard() {
  const project = activeProject();
  const { counts, total, passRate } = computeStats(state.cases);
  const main = document.getElementById("main-content");

  const moduleMap = {};
  state.cases.forEach((c) => {
    const key = c.module || "Uncategorized";
    if (!moduleMap[key]) moduleMap[key] = { total: 0, pass: 0 };
    moduleMap[key].total++;
    if (c.status === "Pass") moduleMap[key].pass++;
  });
  const moduleRows = Object.entries(moduleMap)
    .sort((a, b) => b[1].total - a[1].total)
    .slice(0, 8);

  main.innerHTML = `
    <div class="page-head">
      <div>
        <h1>${escapeHtml(project ? project.name : "Dashboard")}</h1>
        <p class="sub">${total} test case${total === 1 ? "" : "s"} tracked ${project && project.description ? "· " + escapeHtml(project.description) : ""}</p>
      </div>
      <div class="head-actions">
        <button class="btn btn-primary" id="btn-add-case">${icon("plus")} New Test Case</button>
      </div>
    </div>

    <div class="kpi-grid">
      <div class="kpi-card"><div class="kpi-label">Total</div><div class="kpi-value">${total}</div></div>
      <div class="kpi-card pass"><div class="kpi-label">Pass</div><div class="kpi-value">${counts.Pass || 0}</div></div>
      <div class="kpi-card fail"><div class="kpi-label">Fail</div><div class="kpi-value">${counts.Fail || 0}</div></div>
      <div class="kpi-card blocked"><div class="kpi-label">Blocked</div><div class="kpi-value">${counts.Blocked || 0}</div></div>
      <div class="kpi-card notrun"><div class="kpi-label">Not Run</div><div class="kpi-value">${(counts["Not Run"] || 0) + (counts["N/A"] || 0)}</div></div>
    </div>

    <div class="dash-grid">
      <div class="panel">
        <h3>Sign-off readiness <span class="muted-note">(pass rate of executed &amp; total cases)</span></h3>
        <div class="sign-off-gauge">
          <div class="gauge-num">${passRate}%</div>
          <div class="gauge-bar-wrap">
            <div class="gauge-track">
              ${STATUS_LIST.map((s) => {
                const w = total ? ((counts[s] || 0) / total) * 100 : 0;
                if (!w) return "";
                return `<div class="gauge-seg ${STATUS_CLASS[s]}" style="width:${w}%"></div>`;
              }).join("")}
            </div>
            <div class="gauge-legend">
              ${STATUS_LIST.map((s) => `<span><span class="sw" style="background:var(--${STATUS_CLASS[s] === "notrun" ? "notrun" : STATUS_CLASS[s] === "na" ? "na" : STATUS_CLASS[s]})"></span>${s} (${counts[s] || 0})</span>`).join("")}
            </div>
          </div>
        </div>
        <p style="margin-top:14px;font-size:12px;color:var(--muted)">
          ${passRate >= 90
            ? "Pass rate has crossed 90% — this project looks ready for stakeholder sign-off."
            : "Sign-off threshold is typically 90%+ pass rate with zero open High priority failures."}
        </p>
      </div>
      <div class="panel">
        <h3>By module</h3>
        ${moduleRows.length ? moduleRows.map(([name, m]) => {
          const pct = m.total ? Math.round((m.pass / m.total) * 100) : 0;
          return `
            <div class="module-row">
              <div>
                <div class="m-name">${escapeHtml(name)} <span class="m-count">(${m.total})</span></div>
                <div class="module-bar-track"><div class="module-bar-fill" style="width:${pct}%"></div></div>
              </div>
              <div class="m-pct">${pct}%</div>
            </div>`;
        }).join("") : `<p style="color:var(--muted);font-size:12.5px">No modules yet — add a test case to see a breakdown.</p>`}
      </div>
    </div>
  `;
  document.getElementById("btn-add-case").addEventListener("click", () => openCaseDrawer(null));
}

// ---------------- Test Cases view ----------------
function filteredCases() {
  const f = state.filters;
  return state.cases.filter((c) => {
    if (f.status && c.status !== f.status) return false;
    if (f.priority && c.priority !== f.priority) return false;
    if (f.module && (c.module || "Uncategorized") !== f.module) return false;
    if (f.search) {
      const hay = `${c.code} ${c.title} ${c.module} ${c.tester}`.toLowerCase();
      if (!hay.includes(f.search.toLowerCase())) return false;
    }
    return true;
  });
}

function renderCasesView() {
  const main = document.getElementById("main-content");
  const modules = Array.from(new Set(state.cases.map((c) => c.module || "Uncategorized"))).sort();
  const list = filteredCases();

  main.innerHTML = `
    <div class="page-head">
      <div>
        <h1>Test Cases</h1>
        <p class="sub">${activeProject() ? escapeHtml(activeProject().name) : ""}</p>
      </div>
      <div class="head-actions">
        <button class="btn btn-primary" id="btn-add-case">${icon("plus")} New Test Case</button>
      </div>
    </div>
    <div class="toolbar">
      <input type="search" id="f-search" placeholder="Cari judul, ID, module, tester…" value="${escapeHtml(state.filters.search)}" />
      <select id="f-status"><option value="">All statuses</option>${STATUS_LIST.map((s) => `<option ${state.filters.status === s ? "selected" : ""}>${s}</option>`).join("")}</select>
      <select id="f-priority"><option value="">All priorities</option>${PRIORITY_LIST.map((s) => `<option ${state.filters.priority === s ? "selected" : ""}>${s}</option>`).join("")}</select>
      <select id="f-module"><option value="">All modules</option>${modules.map((m) => `<option ${state.filters.module === m ? "selected" : ""}>${escapeHtml(m)}</option>`).join("")}</select>
      <div class="spacer"></div>
      <span class="count-chip">${list.length} of ${state.cases.length} shown</span>
    </div>
    <div class="table-wrap">
      ${list.length ? `
      <table class="tc-table">
        <thead><tr>
          <th style="width:100px">ID</th><th>Test Case</th><th style="width:110px">Status</th>
          <th style="width:80px">Priority</th><th style="width:110px">Tester</th><th style="width:100px">Executed</th>
        </tr></thead>
        <tbody>
          ${list.map((c) => `
            <tr data-id="${c.id}">
              <td><span class="tc-id">${escapeHtml(c.code || "—")}</span></td>
              <td><div class="tc-title">${escapeHtml(c.title)}<span class="tc-module">${escapeHtml(c.module || "Uncategorized")}</span></div></td>
              <td><span class="chip ${STATUS_CLASS[c.status]}">${icon(STATUS_ICON[c.status])}${c.status}</span></td>
              <td><span class="prio ${c.priority}">${c.priority}</span></td>
              <td>${escapeHtml(c.tester || "—")}</td>
              <td>${c.executedAt ? fmtDate(c.executedAt) : "—"}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>` : `
      <div class="empty-state">
        ${icon("empty")}
        <div class="es-title">No test cases match</div>
        <div>Try clearing filters, or add a new test case to get started.</div>
      </div>`}
    </div>
  `;

  document.getElementById("btn-add-case").addEventListener("click", () => openCaseDrawer(null));
  document.getElementById("f-search").addEventListener("input", (e) => { state.filters.search = e.target.value; renderCasesView(); });
  document.getElementById("f-status").addEventListener("change", (e) => { state.filters.status = e.target.value; renderCasesView(); });
  document.getElementById("f-priority").addEventListener("change", (e) => { state.filters.priority = e.target.value; renderCasesView(); });
  document.getElementById("f-module").addEventListener("change", (e) => { state.filters.module = e.target.value; renderCasesView(); });
  main.querySelectorAll("tbody tr").forEach((row) =>
    row.addEventListener("click", () => {
      const c = state.cases.find((x) => x.id === row.dataset.id);
      if (c) openCaseDrawer(c);
    })
  );
}

// ---------------- Drawer editor ----------------
function openCaseDrawer(caseObj) {
  state.editingCase = caseObj ? { ...caseObj } : null;
  const isNew = !caseObj;
  const c = state.editingCase || {
    code: "", module: "", title: "", precondition: "", steps: "", expected: "", actual: "",
    status: "Not Run", priority: "Medium", testType: "Functional", environment: "", tester: "",
    executedAt: "", remarks: "",
  };
  const drawer = document.getElementById("drawer");
  drawer.innerHTML = `
    <div class="drawer-head">
      <h2>${isNew ? "New Test Case" : "Edit Test Case"}</h2>
      <button class="btn btn-ghost btn-sm" id="drawer-close">${icon("x")}</button>
    </div>
    <div class="drawer-body">
      <div class="field-row">
        <div class="field"><label>Test Case ID</label><input id="fld-code" placeholder="Contoh: TC-004" value="${escapeHtml(c.code)}"></div>
        <div class="field"><label>Module / Feature</label><input id="fld-module" placeholder="Contoh: Login, Checkout, Pembayaran" value="${escapeHtml(c.module)}"></div>
      </div>
      <div class="field"><label>Title</label><input id="fld-title" placeholder="Contoh: Pengguna dapat login dengan akun yang valid" value="${escapeHtml(c.title)}"></div>
      <div class="field"><label>Precondition</label><textarea id="fld-pre" placeholder="Contoh: Akun pengguna sudah terdaftar dan aktif">${escapeHtml(c.precondition)}</textarea></div>
      <div class="field"><label>Test Steps</label><textarea id="fld-steps" placeholder="Contoh:&#10;1. Buka halaman login&#10;2. Masukkan email dan password yang valid&#10;3. Klik tombol Masuk">${escapeHtml(c.steps)}</textarea></div>
      <div class="field"><label>Expected Result</label><textarea id="fld-expected" placeholder="Contoh: Pengguna berhasil masuk dan diarahkan ke halaman dashboard">${escapeHtml(c.expected)}</textarea></div>
      <div class="field"><label>Actual Result</label><textarea id="fld-actual" placeholder="Contoh: diisi setelah pengujian dilakukan">${escapeHtml(c.actual)}</textarea></div>
      <div class="field">
        <label>Status</label>
        <div class="status-picker" id="status-picker">
          ${STATUS_LIST.map((s) => `<button type="button" data-status="${s}" class="${STATUS_CLASS[s]} ${c.status === s ? "sel " + STATUS_CLASS[s] : ""}">${s}</button>`).join("")}
        </div>
      </div>
      <div class="field-row">
        <div class="field"><label>Priority</label>
          <select id="fld-priority">${PRIORITY_LIST.map((p) => `<option ${c.priority === p ? "selected" : ""}>${p}</option>`).join("")}</select>
        </div>
        <div class="field"><label>Test Type</label><input id="fld-type" placeholder="Contoh: Functional, UI, Regression" value="${escapeHtml(c.testType)}"></div>
      </div>
      <div class="field-row">
        <div class="field"><label>Environment</label><input id="fld-env" placeholder="Contoh: Chrome / Staging" value="${escapeHtml(c.environment)}"></div>
        <div class="field"><label>Tester</label><input id="fld-tester" placeholder="Contoh: Nama Anda" value="${escapeHtml(c.tester)}"></div>
      </div>
      <div class="field"><label>Execution Date</label><input type="date" id="fld-date" value="${c.executedAt ? new Date(c.executedAt).toISOString().slice(0, 10) : ""}"></div>
      <div class="field"><label>Remarks</label><textarea id="fld-remarks" placeholder="Contoh: dicatat sebagai BUG-142">${escapeHtml(c.remarks)}</textarea></div>
    </div>
    <div class="drawer-foot">
      <div>${isNew ? "" : `<button class="btn btn-danger btn-sm" id="drawer-delete">${icon("trash")} Delete</button>`}</div>
      <div style="display:flex;gap:8px">
        <button class="btn btn-sm" id="drawer-cancel">Cancel</button>
        <button class="btn btn-primary btn-sm" id="drawer-save">Save Test Case</button>
      </div>
    </div>
  `;
  let selectedStatus = c.status;
  drawer.querySelectorAll("#status-picker button").forEach((btn) =>
    btn.addEventListener("click", () => {
      selectedStatus = btn.dataset.status;
      drawer.querySelectorAll("#status-picker button").forEach((b) => {
        b.classList.remove("sel");
      });
      btn.classList.add("sel");
    })
  );
  document.getElementById("drawer-close").addEventListener("click", closeDrawer);
  document.getElementById("drawer-cancel").addEventListener("click", closeDrawer);
  if (!isNew) document.getElementById("drawer-delete").addEventListener("click", () => confirmDeleteCase(caseObj.id));
  document.getElementById("drawer-save").addEventListener("click", async () => {
    const title = document.getElementById("fld-title").value.trim();
    if (!title) { toast("Please enter a test case title.", "err"); return; }
    const dateVal = document.getElementById("fld-date").value;
    const payload = {
      id: caseObj ? caseObj.id : DB.uid("tc"),
      projectId: state.activeProjectId,
      seq: caseObj ? caseObj.seq : await DB.nextSeq(state.activeProjectId),
      code: document.getElementById("fld-code").value.trim() || `TC-${String(caseObj ? caseObj.seq : state.cases.length + 1).padStart(3, "0")}`,
      module: document.getElementById("fld-module").value.trim(),
      title,
      precondition: document.getElementById("fld-pre").value.trim(),
      steps: document.getElementById("fld-steps").value.trim(),
      expected: document.getElementById("fld-expected").value.trim(),
      actual: document.getElementById("fld-actual").value.trim(),
      status: selectedStatus,
      priority: document.getElementById("fld-priority").value,
      testType: document.getElementById("fld-type").value.trim(),
      environment: document.getElementById("fld-env").value.trim(),
      tester: document.getElementById("fld-tester").value.trim(),
      executedAt: dateVal ? new Date(dateVal).getTime() : "",
      remarks: document.getElementById("fld-remarks").value.trim(),
      createdAt: caseObj ? caseObj.createdAt : Date.now(),
      updatedAt: Date.now(),
    };
    await DB.saveCase(payload);
    await loadCases();
    closeDrawer();
    renderView();
    toast(caseObj ? "Test case updated." : "Test case added.", "ok");
  });
  document.getElementById("overlay").classList.add("open");
  drawer.classList.add("open");
}

function closeDrawer() {
  document.getElementById("drawer").classList.remove("open");
  document.getElementById("overlay").classList.remove("open");
}

function confirmDeleteCase(id) {
  openConfirmModal({
    title: "Delete test case?",
    body: "This action cannot be undone.",
    confirmLabel: "Delete",
    danger: true,
    onConfirm: async () => {
      await DB.deleteCase(id);
      await loadCases();
      closeDrawer();
      closeModal();
      renderView();
      toast("Test case deleted.", "ok");
    },
  });
}

// ---------------- Import / Export view ----------------
function renderIOView() {
  const main = document.getElementById("main-content");
  main.innerHTML = `
    <div class="page-head">
      <div><h1>Import / Export</h1><p class="sub">Move test cases in and out as a structured, formatted Excel workbook.</p></div>
    </div>
    <div class="io-grid">
      <div class="io-card">
        <h3>${icon("download")} Export to Excel</h3>
        <p>Generates a formatted .xlsx with a Summary sheet (sign-off stats) and a Test Cases sheet — color-coded status, frozen header, autofilter and dropdown validation.</p>
        <ul class="checklist">
          <li>${icon("check")} Color-coded Pass / Fail / Blocked status</li>
          <li>${icon("check")} Sign-off summary with pass rate</li>
          <li>${icon("check")} Works fully offline once the app has loaded</li>
        </ul>
        <button class="btn btn-primary" id="btn-export">${icon("download")} Export "${escapeHtml(activeProject() ? activeProject().name : "project")}" (.xlsx)</button>
        <button class="btn" id="btn-template" style="margin-left:8px">Download blank template</button>
      </div>
      <div class="io-card">
        <h3>${icon("upload")} Import from Excel</h3>
        <p>Upload an .xlsx exported from UATer (or filled from the template). Rows are matched by column header, so reordering columns is safe.</p>
        <div class="dropzone" id="dropzone">
          <div>${icon("upload")}</div>
          <div style="margin-top:6px"><strong>Click to choose a file</strong> or drag it here</div>
          <div style="margin-top:2px">.xlsx only</div>
        </div>
        <input type="file" id="file-input" accept=".xlsx" class="hidden" />
        <div class="io-log hidden" id="io-log"></div>
      </div>
    </div>
  `;

  document.getElementById("btn-export").addEventListener("click", async () => {
    try {
      toast("Preparing Excel file…");
      await ExcelIO.exportProject(activeProject(), state.cases);
      toast("Excel file downloaded.", "ok");
    } catch (err) {
      toast(err.message || "Export failed.", "err");
    }
  });
  document.getElementById("btn-template").addEventListener("click", async () => {
    try {
      await ExcelIO.downloadTemplate(activeProject() ? activeProject().name : "uat");
      toast("Template downloaded.", "ok");
    } catch (err) {
      toast(err.message || "Could not build template.", "err");
    }
  });

  const dropzone = document.getElementById("dropzone");
  const fileInput = document.getElementById("file-input");
  dropzone.addEventListener("click", () => fileInput.click());
  ["dragenter", "dragover"].forEach((evt) =>
    dropzone.addEventListener(evt, (e) => { e.preventDefault(); dropzone.classList.add("drag"); })
  );
  ["dragleave", "drop"].forEach((evt) =>
    dropzone.addEventListener(evt, (e) => { e.preventDefault(); dropzone.classList.remove("drag"); })
  );
  dropzone.addEventListener("drop", (e) => {
    const file = e.dataTransfer.files[0];
    if (file) handleImportFile(file);
  });
  fileInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (file) handleImportFile(file);
    fileInput.value = "";
  });
}

async function handleImportFile(file) {
  const logBox = document.getElementById("io-log");
  logBox.classList.remove("hidden");
  logBox.innerHTML = `<div>Reading ${escapeHtml(file.name)}…</div>`;
  try {
    const { rows, errors } = await ExcelIO.parseFile(file);
    if (!rows.length) {
      logBox.innerHTML += `<div class="err">No valid rows found. Make sure the "Test Case Title" column is filled in.</div>`;
      return;
    }
    const existingByCode = new Map(state.cases.filter((c) => c.code).map((c) => [c.code, c]));
    let added = 0, updated = 0;
    const toSave = [];
    let seq = await DB.nextSeq(state.activeProjectId);
    for (const r of rows) {
      const match = r.code && existingByCode.get(r.code);
      const base = match || {
        id: DB.uid("tc"), projectId: state.activeProjectId, seq: seq++, createdAt: Date.now(),
      };
      toSave.push({
        ...base,
        projectId: state.activeProjectId,
        code: r.code || base.code || `TC-${String(base.seq).padStart(3, "0")}`,
        module: r.module || "",
        title: r.title,
        precondition: r.precondition || "",
        steps: r.steps || "",
        expected: r.expected || "",
        actual: r.actual || "",
        status: r.status || "Not Run",
        priority: r.priority || "Medium",
        testType: r.testType || "",
        environment: r.environment || "",
        tester: r.tester || "",
        executedAt: r.executedAt ? new Date(r.executedAt).getTime() || "" : "",
        remarks: r.remarks || "",
        updatedAt: Date.now(),
      });
      if (match) updated++; else added++;
    }
    await DB.bulkSaveCases(toSave);
    await loadCases();
    renderCasesView();
    logBox.innerHTML = `
      <div class="ok">✓ Imported successfully: ${added} added, ${updated} updated.</div>
      ${errors.map((e) => `<div class="err">${escapeHtml(e)}</div>`).join("")}
    `;
    toast(`Import complete: ${added} added, ${updated} updated.`, "ok");
  } catch (err) {
    logBox.innerHTML = `<div class="err">Import failed: ${escapeHtml(err.message || String(err))}</div>`;
    toast("Import failed.", "err");
  }
}

// ---------------- Settings ----------------
function renderSettingsView() {
  const project = activeProject();
  const main = document.getElementById("main-content");
  main.innerHTML = `
    <div class="page-head"><div><h1>Settings</h1><p class="sub">Project and app preferences — stored locally on this device.</p></div></div>
    <div class="settings-grid">
      <div class="panel">
        <h3>Project</h3>
        <p style="color:var(--muted);font-size:12.5px;margin:0 0 12px">
          <strong>${escapeHtml(project ? project.name : "—")}</strong><br>
          ${state.cases.length} test case${state.cases.length === 1 ? "" : "s"} · created ${project ? fmtDate(project.createdAt) : "—"}
        </p>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn" id="btn-rename2">Rename project</button>
          <button class="btn btn-danger" id="btn-clear-cases">${icon("trash")} Clear all test cases</button>
          <button class="btn btn-danger" id="btn-delete-project">${icon("trash")} Delete this project</button>
        </div>
      </div>
      <div class="panel">
        <h3>Offline &amp; storage</h3>
        <p style="color:var(--muted);font-size:12.5px">
          All data is stored in this browser's IndexedDB — nothing is sent to a server.
          The app shell is cached for offline use once you've loaded it while online.
          Use Export regularly to keep a backup outside the browser.
        </p>
      </div>
      <div class="panel">
        <h3>About</h3>
        <p style="color:var(--muted);font-size:12.5px">UATer — offline-first User Acceptance Testing tracker.<br>Version 1.0.0</p>
      </div>
    </div>
  `;
  document.getElementById("btn-rename2").addEventListener("click", openRenameProjectModal);
  document.getElementById("btn-clear-cases").addEventListener("click", () => {
    openConfirmModal({
      title: "Clear all test cases?",
      body: `This deletes all ${state.cases.length} test case(s) in "${project.name}". This cannot be undone.`,
      confirmLabel: "Clear all",
      danger: true,
      onConfirm: async () => {
        await DB.deleteCasesByProject(state.activeProjectId);
        await loadCases();
        closeModal();
        renderSettingsView();
        toast("All test cases cleared.", "ok");
      },
    });
  });
  document.getElementById("btn-delete-project").addEventListener("click", () => {
    if (state.projects.length <= 1) {
      toast("You need at least one project. Create another before deleting this one.", "err");
      return;
    }
    openConfirmModal({
      title: "Delete project?",
      body: `"${project.name}" and all its test cases will be permanently deleted.`,
      confirmLabel: "Delete project",
      danger: true,
      onConfirm: async () => {
        await DB.deleteCasesByProject(state.activeProjectId);
        await DB.deleteProject(state.activeProjectId);
        state.projects = await DB.listProjects();
        state.activeProjectId = state.projects[0].id;
        localStorage.setItem("uat_active_project", state.activeProjectId);
        await loadCases();
        closeModal();
        renderSidebar();
        setView("dashboard");
        toast("Project deleted.", "ok");
      },
    });
  });
}

// ---------------- Modals ----------------
function openConfirmModal({ title, body, confirmLabel, danger, onConfirm }) {
  const box = document.getElementById("modal-box");
  box.innerHTML = `
    <h3>${escapeHtml(title)}</h3>
    <p>${escapeHtml(body)}</p>
    <div class="modal-actions">
      <button class="btn" id="modal-cancel">Cancel</button>
      <button class="btn ${danger ? "btn-danger" : "btn-primary"}" id="modal-confirm">${escapeHtml(confirmLabel)}</button>
    </div>
  `;
  document.getElementById("modal-cancel").addEventListener("click", closeModal);
  document.getElementById("modal-confirm").addEventListener("click", onConfirm);
  document.getElementById("overlay").classList.add("open");
  box.classList.add("open");
}

function openNewProjectModal() {
  const box = document.getElementById("modal-box");
  box.innerHTML = `
    <h3>New project</h3>
    <p>A project groups its own set of test cases.</p>
    <div class="field"><label>Project name</label><input id="np-name" placeholder="Contoh: UAT Aplikasi Mobile v2.3"></div>
    <div class="field"><label>Description (optional)</label><input id="np-desc" placeholder="Contoh: Cakupan rilis, sprint, dsb."></div>
    <div class="modal-actions">
      <button class="btn" id="modal-cancel">Cancel</button>
      <button class="btn btn-primary" id="np-create">Create project</button>
    </div>
  `;
  document.getElementById("modal-cancel").addEventListener("click", closeModal);
  document.getElementById("np-create").addEventListener("click", async () => {
    const name = document.getElementById("np-name").value.trim();
    if (!name) { toast("Please enter a project name.", "err"); return; }
    const desc = document.getElementById("np-desc").value.trim();
    const p = await DB.createProject(name, desc);
    state.projects = await DB.listProjects();
    state.activeProjectId = p.id;
    localStorage.setItem("uat_active_project", p.id);
    await loadCases();
    closeModal();
    renderSidebar();
    setView("dashboard");
    toast("Project created.", "ok");
  });
  document.getElementById("overlay").classList.add("open");
  box.classList.add("open");
}

function openRenameProjectModal() {
  const project = activeProject();
  if (!project) return;
  const box = document.getElementById("modal-box");
  box.innerHTML = `
    <h3>Rename project</h3>
    <div class="field"><label>Project name</label><input id="rp-name" value="${escapeHtml(project.name)}"></div>
    <div class="field"><label>Description</label><input id="rp-desc" value="${escapeHtml(project.description || "")}"></div>
    <div class="modal-actions">
      <button class="btn" id="modal-cancel">Cancel</button>
      <button class="btn btn-primary" id="rp-save">Save</button>
    </div>
  `;
  document.getElementById("modal-cancel").addEventListener("click", closeModal);
  document.getElementById("rp-save").addEventListener("click", async () => {
    const name = document.getElementById("rp-name").value.trim();
    if (!name) { toast("Please enter a project name.", "err"); return; }
    project.name = name;
    project.description = document.getElementById("rp-desc").value.trim();
    const store = await (await DB.listProjects.call ? null : null); // no-op guard
    await saveProjectEdits(project);
    state.projects = await DB.listProjects();
    closeModal();
    renderSidebar();
    renderView();
    toast("Project updated.", "ok");
  });
  document.getElementById("overlay").classList.add("open");
  box.classList.add("open");
}

async function saveProjectEdits(project) {
  const db = await new Promise((resolve, reject) => {
    const req = indexedDB.open("uat_bench_db", 1);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return new Promise((resolve, reject) => {
    const store = db.transaction("projects", "readwrite").objectStore("projects");
    const req = store.put(project);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

function closeModal() {
  document.getElementById("modal-box").classList.remove("open");
  if (!document.getElementById("drawer").classList.contains("open")) {
    document.getElementById("overlay").classList.remove("open");
  }
}

// ---------------- Connectivity + install + service worker ----------------
function monitorConnectivity() {
  const dot = document.getElementById("conn-dot");
  const label = document.getElementById("conn-label");
  function update() {
    if (navigator.onLine) {
      dot.classList.remove("offline");
      label.textContent = "Online — data stored on this device";
    } else {
      dot.classList.add("offline");
      label.textContent = "Offline — still fully usable";
    }
  }
  window.addEventListener("online", update);
  window.addEventListener("offline", update);
  update();
}

function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {
        /* offline-first still works via IndexedDB even if SW registration fails */
      });
    });
  }
}

function watchInstallPrompt() {
  const btn = document.getElementById("btn-install");
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    state.deferredInstallPrompt = e;
    btn.classList.remove("hidden");
  });
  btn.addEventListener("click", async () => {
    if (!state.deferredInstallPrompt) return;
    state.deferredInstallPrompt.prompt();
    await state.deferredInstallPrompt.userChoice;
    state.deferredInstallPrompt = null;
    btn.classList.add("hidden");
  });
  window.addEventListener("appinstalled", () => btn.classList.add("hidden"));
}

document.addEventListener("DOMContentLoaded", init);
