// GrokxSEO AI Client Acquisition & Sales Operating System — Frontend Controller
// 100% backed by Cloudflare Pages Functions + Cloudflare D1 (zero localStorage primary storage)

let currentView = "overview";
let currentUser = null;
let authInitialized = true;
const activePollers = new Map(); // jobId -> interval/running flag

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
}

function toast(msg, isErr = false) {
  const wrap = document.getElementById("toastWrap");
  const el = document.createElement("div");
  el.className = "toast" + (isErr ? " err" : "");
  el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(() => el.remove(), 4200);
}

async function api(path, opts = {}) {
  const res = await fetch(`/api/${path}`, {
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", ...(opts.headers || {}) },
    ...opts,
  });
  const ct = res.headers.get("content-type") || "";
  const data = ct.includes("application/json") ? await res.json() : await res.text();
  if (!res.ok) {
    if (res.status === 401 && path !== "auth/login" && path !== "auth/status") {
      showAuthGate(true);
    }
    throw new Error(data?.error || `HTTP ${res.status}`);
  }
  return data;
}

/* ==================== AUTHENTICATION ==================== */
async function initAuth() {
  try {
    const st = await api("auth/status");
    authInitialized = st.initialized;
    if (st.authenticated && st.user) {
      currentUser = st.user;
      showApp();
    } else {
      showAuthGate(st.initialized);
    }
  } catch (e) {
    toast("Failed to connect to backend API: " + e.message, true);
  }
}

function showAuthGate(initialized) {
  document.getElementById("authScreen").classList.remove("hidden");
  document.getElementById("appShell").classList.add("hidden");
  document.getElementById("authNameField").classList.toggle("hidden", initialized);
  document.getElementById("authTitle").textContent = initialized ? "Sign In to GrokxSEO OS" : "Create Owner Account (First-Time Setup)";
  document.getElementById("authSubtitle").textContent = initialized
    ? "Enter your owner credentials to access the Cloudflare D1 CRM."
    : "Set up your protected owner account to secure the CRM and AI employees.";
  document.getElementById("authSubmitBtn").textContent = initialized ? "Sign In" : "Create Owner Account";
}

function showApp() {
  document.getElementById("authScreen").classList.add("hidden");
  document.getElementById("appShell").classList.remove("hidden");
  document.getElementById("userLabel").textContent = `${currentUser.name} (${currentUser.role})`;
  go("overview");
}

document.getElementById("authForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const errEl = document.getElementById("authErr");
  errEl.textContent = "";
  const email = document.getElementById("authEmail").value.trim();
  const password = document.getElementById("authPassword").value;
  const name = document.getElementById("authName").value.trim() || "Owner";
  try {
    const endpoint = authInitialized ? "auth/login" : "auth/setup";
    const res = await api(endpoint, { method: "POST", body: JSON.stringify({ email, password, name }) });
    currentUser = res.user;
    authInitialized = true;
    toast(`Welcome, ${currentUser.name}`);
    showApp();
  } catch (err) {
    errEl.textContent = err.message;
  }
});

async function logout() {
  await api("auth/logout", { method: "POST" }).catch(() => {});
  currentUser = null;
  showAuthGate(true);
}

/* ==================== NAVIGATION ==================== */
const VIEW_TITLES = {
  overview: "Overview",
  hunter: "Employee 01 — Global Lead Hunter",
  auditor: "Employee 02 — Commercial Auditor",
  writer: "Employee 03 — Outreach Writer",
  closer: "Employee 04 — Sales Closer",
  leads: "All Leads CRM",
  campaigns: "Campaigns",
  pipeline: "Outreach Pipeline & 9-Column Sheet",
  sales: "Sales Opportunities & Orders",
  analytics: "Employee Performance Analytics",
  activity: "Activity Logs",
  database: "Database Management (Import / Export / Backup)",
  integrations: "API Integrations Status",
  settings: "Settings & Prompt Versioning",
};

async function go(view, searchOverride = null) {
  currentView = view;
  document.getElementById("sidebar").classList.remove("open");
  document.getElementById("pageTitle").textContent = VIEW_TITLES[view] || view;
  document.querySelectorAll(".nav-item").forEach((b) => b.classList.toggle("active", b.dataset.view === view));

  const root = document.getElementById("viewRoot");
  root.innerHTML = `<div class="card small">Loading ${esc(VIEW_TITLES[view] || view)} from Cloudflare D1...</div>`;

  try {
    if (view === "overview") await renderOverview();
    else if (view === "hunter") await renderHunter();
    else if (view === "auditor") await renderAuditor();
    else if (view === "writer") await renderWriter();
    else if (view === "closer") await renderCloser();
    else if (view === "leads") await renderLeads(searchOverride);
    else if (view === "campaigns") await renderCampaigns();
    else if (view === "pipeline") await renderPipeline();
    else if (view === "sales") await renderSales();
    else if (view === "analytics") await renderAnalytics();
    else if (view === "activity") await renderActivity();
    else if (view === "database") await renderDatabase();
    else if (view === "integrations") await renderIntegrations();
    else if (view === "settings") await renderSettings();
  } catch (err) {
    root.innerHTML = `<div class="card" style="border-color:var(--red)"><strong>Error:</strong> ${esc(err.message)}</div>`;
  }
}

/* ==================== JOB RUNNER (START / PAUSE / RESUME / STOP / CANCEL) ==================== */
async function startJob(employeeKey, payload) {
  const res = await api("jobs/start", { method: "POST", body: JSON.stringify({ employee_key: employeeKey, ...payload }) });
  toast(`Started ${employeeKey.toUpperCase()} job ${res.job.id}`);
  runJobTicker(res.job.id, employeeKey);
  return res.job;
}

async function controlJob(jobId, action, employeeKey) {
  const res = await api(`jobs/${jobId}/${action}`, { method: "POST" });
  toast(`Job ${jobId} → ${res.job.status.toUpperCase()}`);
  if (action === "resume") runJobTicker(jobId, employeeKey);
  else activePollers.delete(jobId);
  if (currentView === employeeKey || currentView === "overview") go(currentView);
}

async function runJobTicker(jobId, employeeKey) {
  if (activePollers.has(jobId)) return;
  activePollers.set(jobId, true);
  try {
    while (activePollers.get(jobId)) {
      const res = await api(`jobs/${jobId}/tick`, { method: "POST", body: JSON.stringify({}) });
      const job = res.job;
      updateJobCardInDom(job);
      if (!job || job.status !== "running") {
        activePollers.delete(jobId);
        if (job?.status === "completed") toast(`Job ${jobId} completed (${job.completed_qty}/${job.requested_qty})`);
        if (currentView === employeeKey || currentView === "overview") go(currentView);
        break;
      }
      await new Promise((r) => setTimeout(r, 700));
    }
  } catch (err) {
    activePollers.delete(jobId);
    toast(`Job ${jobId} tick error: ${err.message}`, true);
  }
}

function renderJobCard(j) {
  const pct = j.requested_qty > 0 ? Math.min(100, Math.round((j.completed_qty / j.requested_qty) * 100)) : 0;
  const remaining = Math.max(0, j.requested_qty - j.completed_qty);
  const badgeClass = j.status === "completed" ? "ok" : j.status === "running" ? "info" : j.status === "paused" ? "warn" : "danger";
  return `
    <div class="job-box" id="job-box-${esc(j.id)}">
      <div class="row-flex" style="justify-content:space-between">
        <div>
          <strong>${esc(j.id)}</strong>
          <span class="badge ${badgeClass}" style="margin-left:6px">${esc(j.status.toUpperCase())}</span>
          <span class="small" style="margin-left:8px">Requested: ${j.requested_qty} · Completed: ${j.completed_qty} · Failed: ${j.failed_qty} · Skipped: ${j.skipped_qty} · Remaining: ${remaining}</span>
        </div>
        <div class="row-flex">
          ${j.status === "running" ? `<button class="warn" onclick="controlJob('${esc(j.id)}','pause','${esc(j.employee_key)}')">⏸ PAUSE</button>` : ""}
          ${j.status === "paused" ? `<button class="primary" onclick="controlJob('${esc(j.id)}','resume','${esc(j.employee_key)}')">▶ RESUME</button>` : ""}
          ${["running","paused"].includes(j.status) ? `<button class="danger" onclick="controlJob('${esc(j.id)}','stop','${esc(j.employee_key)}')">⏹ STOP</button>` : ""}
          ${["running","paused","queued"].includes(j.status) ? `<button class="danger" onclick="controlJob('${esc(j.id)}','cancel','${esc(j.employee_key)}')">✕ CANCEL</button>` : ""}
        </div>
      </div>
      <div class="progress"><div class="progress-fill" style="width:${pct}%"></div></div>
      <div class="small">Progress: ${pct}% · Checkpoint: ${j.checkpoint_cursor} · Started: ${esc(j.started_at)} · Last activity: ${esc(j.last_activity_at)}</div>
    </div>
  `;
}

function updateJobCardInDom(j) {
  const el = document.getElementById(`job-box-${j.id}`);
  if (el) el.outerHTML = renderJobCard(j);
}

/* ==================== 1. OVERVIEW ==================== */
async function renderOverview() {
  const data = await api("overview");
  const s = data.stats;
  const zeroBanner = s.total_leads === 0 ? `
    <div class="card" style="border-color:rgba(56,189,248,.45);background:linear-gradient(135deg,rgba(14,165,233,.08),rgba(99,102,241,.08))">
      <div class="card-head">
        <div>
          <span class="badge info">CAMPAIGN STATUS: NOT STARTED</span>
          <h2 style="margin-top:8px">System Ready for Your First Operational Campaign</h2>
          <div class="small" style="margin-top:4px">All 4 AI employees are <strong>IDLE</strong> and connected to Cloudflare D1. Zero fake or sample leads are shown.${s.archived_records ? ` (${s.archived_records} historical verification record(s) safely archived.)` : ""}</div>
        </div>
        <div class="row-flex">
          <button class="primary" onclick="go('campaigns')">🚀 Create &amp; Start First Campaign</button>
          <button onclick="go('hunter')">🎯 Open Lead Hunter</button>
        </div>
      </div>
    </div>
  ` : "";

  document.getElementById("viewRoot").innerHTML = `
    ${zeroBanner}

    <div class="grid-4">
      <div class="stat"><div class="stat-label">Total Leads</div><div class="stat-val">${s.total_leads}</div><div class="stat-sub">Operational D1 records</div></div>
      <div class="stat"><div class="stat-label">Websites Discovered</div><div class="stat-val">${s.websites_discovered}</div><div class="stat-sub">${s.websites_analyzed} websites analysed</div></div>
      <div class="stat"><div class="stat-label">SEO Opportunities</div><div class="stat-val" style="color:var(--cyan)">${s.seo_opportunities}</div><div class="stat-sub">${s.backlink_opportunities} backlink opportunities</div></div>
      <div class="stat"><div class="stat-label">Commercially Qualified</div><div class="stat-val" style="color:var(--indigo)">${s.commercially_qualified}</div><div class="stat-sub">${s.auditor_approved} Auditor approved</div></div>
      <div class="stat"><div class="stat-label">Writer Drafts Ready</div><div class="stat-val">${s.writer_drafts_ready}</div><div class="stat-sub">${s.messages_approved} messages approved</div></div>
      <div class="stat"><div class="stat-label">Messages Sent</div><div class="stat-val">${s.messages_sent}</div><div class="stat-sub">Today: ${s.sent_today} / ${s.daily_send_limit} safe cap</div></div>
      <div class="stat"><div class="stat-label">Replies Received</div><div class="stat-val">${s.replies_received}</div><div class="stat-sub">${s.positive_replies} positive · ${s.dnc_count} DNC</div></div>
      <div class="stat"><div class="stat-label">Meetings &amp; Sales</div><div class="stat-val" style="color:var(--green)">${s.meetings_booked} / ${s.sales_closed}</div><div class="stat-sub">Revenue: $${Number(s.revenue_usd || 0).toLocaleString()}</div></div>
    </div>

    <div class="card">
      <div class="card-head">
        <h2>Four AI Employees — Live Execution Controls</h2>
        <span class="small">Real backend jobs persisted in Cloudflare D1</span>
      </div>
      <div class="grid-2">
        ${data.employees.map((e) => {
          const j = e.current_job;
          const st = (j && ["running","paused","queued"].includes(j.status)) ? j.status.toUpperCase() : e.status.toUpperCase();
          const bCls = st === "RUNNING" ? "info" : st === "PAUSED" ? "warn" : st === "FAILED" ? "danger" : "ok";
          return `
            <div class="job-box">
              <div class="row-flex" style="justify-content:space-between;margin-bottom:6px">
                <div>
                  <strong>${esc(e.display_name)}</strong>
                  <div class="small">${esc(e.role_title)} · Prompt v${e.active_prompt_version}</div>
                </div>
                <span class="badge ${bCls}">${esc(st)}</span>
              </div>
              <div class="small" style="margin-bottom:8px">
                Current Job: <strong>${esc(j ? j.id : "None")}</strong> · Completed: <strong>${e.tasks_completed}</strong> · Remaining: <strong>${e.tasks_remaining}</strong> · Errors: <strong>${e.errors}</strong>
                <br>Last Activity: ${esc(e.last_activity || "Never")}
              </div>
              <div class="row-flex">
                ${e.employee_key !== "closer" && st !== "RUNNING" && st !== "PAUSED" ? `<button class="primary" onclick="go('${esc(e.employee_key)}')">▶ Start</button>` : ""}
                ${j && j.status === "running" ? `<button class="warn" onclick="controlJob('${esc(j.id)}','pause','${esc(e.employee_key)}')">⏸ Pause</button>` : ""}
                ${j && j.status === "paused" ? `<button class="primary" onclick="controlJob('${esc(j.id)}','resume','${esc(e.employee_key)}')">▶ Resume</button>` : ""}
                ${j && ["running","paused"].includes(j.status) ? `<button class="danger" onclick="controlJob('${esc(j.id)}','stop','${esc(e.employee_key)}')">⏹ Stop</button>` : ""}
                <button onclick="go('${esc(e.employee_key)}')">Workspace →</button>
              </div>
            </div>
          `;
        }).join("")}
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-head"><h2>Active &amp; Recent Campaigns</h2><button class="primary" onclick="go('campaigns')">Manage Campaigns</button></div>
        ${data.campaigns && data.campaigns.length ? data.campaigns.map((c) => `
          <div class="job-box">
            <div class="row-flex" style="justify-content:space-between">
              <strong>${esc(c.name)}</strong>
              <span class="badge ${c.status === "active" ? "info" : "warn"}">${esc(c.status.toUpperCase())}</span>
            </div>
            <div class="small" style="margin-top:4px">
              Requested: ${c.requested_qty} · Discovered: ${c.discovered_qty} · Analysed: ${c.analyzed_qty} · Audited: ${c.audited_qty} · Approved: ${c.approved_qty} · Rejected: ${c.rejected_qty} · Drafts: ${c.drafted_qty}
            </div>
          </div>
        `).join("") : '<div class="small">No operational campaigns started yet. Click <strong>Manage Campaigns</strong> to launch your first campaign.</div>'}
      </div>

      <div class="card">
        <div class="card-head"><h2>Recent Background Jobs</h2></div>
        ${data.activeJobs.length ? data.activeJobs.map(renderJobCard).join("") : '<div class="small">Status: <strong>IDLE</strong>. No operational jobs have been run yet.</div>'}
      </div>
    </div>
  `;
  data.activeJobs.filter((j) => j.status === "running").forEach((j) => runJobTicker(j.id, j.employee_key));
}

/* ==================== 2. EMPLOYEE 01 — LEAD HUNTER ==================== */
async function renderHunter() {
  const [jobsRes, campRes] = await Promise.all([api("jobs?employee=hunter"), api("campaigns")]);
  document.getElementById("viewRoot").innerHTML = `
    <div class="grid-2">
      <div class="card">
        <h3>🎯 Start Global Lead Hunter Batch Job</h3>
        <div class="grid-2">
          <div class="field"><label>Batch Quantity</label>
            <select id="hQty"><option value="20">20 leads</option><option value="50">50 leads</option><option value="100">100 leads</option><option value="custom">Custom...</option></select>
          </div>
          <div class="field"><label>Custom Qty (if selected)</label><input id="hCustomQty" type="number" min="1" max="200" value="25"></div>
          <div class="field"><label>Target Track</label>
            <select id="hTrack"><option value="agency">Agencies (Wholesale / White-Label)</option><option value="direct">Direct Clients (B2B SaaS / AI / Brands)</option><option value="mixed">Mixed (Agencies + Direct)</option></select>
          </div>
          <div class="field"><label>Country / Region</label>
            <select id="hCountry"><option value="United States">United States</option><option value="United Kingdom">United Kingdom</option><option value="Canada">Canada</option><option value="Australia">Australia</option><option value="Worldwide">Worldwide</option></select>
          </div>
          <div class="field"><label>Industry / Niche</label><input id="hIndustry" value="Any" placeholder="SEO, B2B SaaS, AI, FinTech, Any"></div>
          <div class="field"><label>Assign to Campaign</label>
            <select id="hCamp">${campRes.campaigns.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join("")}</select>
          </div>
        </div>
        <button class="primary" onclick="triggerHunter()">▶ START Lead Hunter Job</button>
        <p class="small" style="margin-top:8px">Automatically skips duplicate domains and Do-Not-Contact records. Saves directly into Cloudflare D1.</p>
      </div>

      <div class="card">
        <h3>+ Add Single Qualified Lead Manually</h3>
        <div class="grid-2">
          <div class="field"><label>Company Name *</label><input id="mName" placeholder="Acme SEO Agency"></div>
          <div class="field"><label>Website *</label><input id="mWeb" placeholder="https://acmeseo.com"></div>
          <div class="field"><label>Track</label><select id="mType"><option value="agency">Agency</option><option value="direct">Direct Brand</option></select></div>
          <div class="field"><label>Country</label><input id="mCountry" value="United States"></div>
          <div class="field"><label>Industry</label><input id="mInd" placeholder="SEO & Digital PR"></div>
          <div class="field"><label>Public Email</label><input id="mEmail" placeholder="hello@acmeseo.com"></div>
        </div>
        <button class="success" onclick="addManualLead()">Save Lead to D1</button>
      </div>
    </div>

    <div class="card">
      <div class="card-head"><h2>Lead Hunter Job Queue &amp; Execution History</h2></div>
      ${jobsRes.jobs.length ? jobsRes.jobs.map(renderJobCard).join("") : '<div class="small">No Lead Hunter jobs yet.</div>'}
    </div>
  `;
  jobsRes.jobs.filter((j) => j.status === "running").forEach((j) => runJobTicker(j.id, "hunter"));
}

async function triggerHunter() {
  const qtySel = document.getElementById("hQty").value;
  const qty = qtySel === "custom" ? Number(document.getElementById("hCustomQty").value || 20) : Number(qtySel);
  await startJob("hunter", {
    requested_qty: qty,
    business_type: document.getElementById("hTrack").value,
    country: document.getElementById("hCountry").value,
    industry: document.getElementById("hIndustry").value.trim() || "Any",
    campaign_id: Number(document.getElementById("hCamp").value || 0) || null,
  });
  go("hunter");
}

async function addManualLead() {
  try {
    await api("leads", {
      method: "POST",
      body: JSON.stringify({
        company_name: document.getElementById("mName").value.trim(),
        website: document.getElementById("mWeb").value.trim(),
        business_type: document.getElementById("mType").value,
        country: document.getElementById("mCountry").value.trim(),
        industry: document.getElementById("mInd").value.trim(),
        public_email: document.getElementById("mEmail").value.trim(),
      }),
    });
    toast("Lead saved to Cloudflare D1!");
    go("leads");
  } catch (e) { toast(e.message, true); }
}

/* ==================== 3. EMPLOYEE 02 — COMMERCIAL AUDITOR ==================== */
async function renderAuditor() {
  const [jobsRes, leadsRes] = await Promise.all([api("jobs?employee=auditor"), api("leads?limit=50")]);
  const pendingCount = leadsRes.leads.filter((l) => ["new", "Unverified", "Needs review"].includes(l.verification_status) && !l.is_dnc).length;
  document.getElementById("viewRoot").innerHTML = `
    <div class="card">
      <div class="card-head">
        <div>
          <h2>🔍 Commercial Auditor — Live Website &amp; Mandatory Social Verification</h2>
          <div class="small">Queued unaudited leads: <strong>${pendingCount}</strong> · Scores every lead out of 100 (A: 85–100, B: 70–84, C: 50–69, D: &lt;50)</div>
        </div>
        <div class="row-flex">
          <select id="audQty" style="width:130px"><option value="10">10 leads</option><option value="20" selected>20 leads</option><option value="50">50 leads</option></select>
          <button class="primary" onclick="startJob('auditor',{requested_qty:Number(document.getElementById('audQty').value)}).then(()=>go('auditor'))">▶ START Auditor Job</button>
        </div>
      </div>
      ${jobsRes.jobs.length ? jobsRes.jobs.slice(0, 4).map(renderJobCard).join("") : '<div class="small">No Auditor jobs run yet.</div>'}
    </div>

    <div class="card">
      <div class="card-head"><h2>Audit Results &amp; Social Verification Queue</h2></div>
      <div class="table-wrap"><table>
        <thead><tr><th>Company</th><th>Type</th><th>Score</th><th>Grade</th><th>Status</th><th>Verified Socials</th><th>Latest Verified Finding</th><th>Actions</th></tr></thead>
        <tbody>
          ${leadsRes.leads.map((l) => `
            <tr>
              <td><a href="#" onclick="openLeadModal(${l.id});return false"><strong>${esc(l.company_name)}</strong></a><div class="small">${esc(l.domain)}</div></td>
              <td><span class="badge info">${esc(l.business_type)}</span></td>
              <td><strong>${l.audit_score}/100</strong></td>
              <td><span class="badge ${l.audit_grade === "A" || l.audit_grade === "B" ? "ok" : "warn"}">${esc(l.audit_grade || "—")}</span></td>
              <td><span class="badge ${l.verification_status === "Approved" ? "ok" : l.is_dnc ? "danger" : "warn"}">${esc(l.verification_status)}</span></td>
              <td>${l.social_count || 0} verified</td>
              <td class="small">${esc(l.latest_finding || "Not audited yet")}</td>
              <td class="row-flex">
                <button onclick="runSingleAudit(${l.id})">🔍 Audit Now</button>
                <button onclick="openLeadModal(${l.id})">Inspect</button>
              </td>
            </tr>
          `).join("")}
        </tbody>
      </table></div>
    </div>
  `;
  jobsRes.jobs.filter((j) => j.status === "running").forEach((j) => runJobTicker(j.id, "auditor"));
}

async function runSingleAudit(leadId) {
  try {
    toast("Running live HTTP & social audit...");
    const r = await api(`leads/${leadId}/audit`, { method: "POST" });
    toast(`Audited! Score: ${r.audit.total_score}/100 (${r.audit.final_status})`);
    go("auditor");
  } catch (e) { toast(e.message, true); }
}

/* ==================== 4. EMPLOYEE 03 — OUTREACH WRITER ==================== */
async function renderWriter() {
  const [jobsRes, leadsRes] = await Promise.all([api("jobs?employee=writer"), api("leads?limit=80")]);
  const eligible = leadsRes.leads.filter((l) => ["Approved", "Approved with limitations"].includes(l.verification_status) && !l.is_dnc);
  document.getElementById("viewRoot").innerHTML = `
    <div class="card">
      <div class="card-head">
        <div>
          <h2>✍️ Outreach Writer — Approved Leads Only (Human-in-the-Loop)</h2>
          <div class="small">Eligible approved leads: <strong>${eligible.length}</strong> · All messages stay as drafts until manually approved.</div>
        </div>
        <div class="row-flex">
          <select id="wrTemplate" style="width:210px">
            <option value="">Auto-match (Agency vs Direct)</option>
            <option value="white_label">White-Label Fulfilment (Agency)</option>
            <option value="agency_partnership">Agency Partnership</option>
            <option value="editorial_placement">High-Authority Editorial</option>
            <option value="digital_pr">Digital PR</option>
          </select>
          <select id="wrQty" style="width:120px"><option value="10">10 leads</option><option value="20" selected>20 leads</option></select>
          <button class="primary" onclick="startJob('writer',{requested_qty:Number(document.getElementById('wrQty').value),template_type:document.getElementById('wrTemplate').value}).then(()=>go('writer'))">▶ START Writer Job</button>
        </div>
      </div>
      ${jobsRes.jobs.length ? jobsRes.jobs.slice(0, 3).map(renderJobCard).join("") : '<div class="small">No Writer jobs run yet.</div>'}
    </div>

    <div class="card">
      <div class="card-head"><h2>Approved Outreach Queue &amp; Draft Approvals</h2></div>
      <div class="table-wrap"><table>
        <thead><tr><th>Company</th><th>Contact</th><th>Draft Status</th><th>Subject &amp; Preview</th><th>Actions</th></tr></thead>
        <tbody>
          ${eligible.map((l) => `
            <tr>
              <td><a href="#" onclick="openLeadModal(${l.id});return false"><strong>${esc(l.company_name)}</strong></a><div class="small">${esc(l.business_type)} · Score ${l.audit_score}</div></td>
              <td class="small">${esc(l.public_email || l.contact_page || l.website)}</td>
              <td><span class="badge ${l.outreach_status === "sent" ? "ok" : l.latest_draft_status === "approved" ? "info" : "warn"}">${esc(l.outreach_status === "sent" ? "SENT" : (l.latest_draft_status || "NO DRAFT").toUpperCase())}</span></td>
              <td class="small"><strong>${esc(l.latest_email_subject || "—")}</strong><br>${esc((l.latest_email_preview || "").slice(0, 120))}</td>
              <td class="row-flex">
                <button onclick="runSingleDraft(${l.id})">✍️ Draft</button>
                ${l.latest_draft_id && l.latest_draft_status === "draft" ? `<button class="success" onclick="approveDraft(${l.latest_draft_id})">✓ Approve</button>` : ""}
                ${l.latest_draft_id && l.latest_draft_status === "approved" && l.outreach_status !== "sent" ? `<button class="primary" onclick="logManualSend(${l.id},${l.latest_draft_id})">📨 Log Sent</button>` : ""}
                <button onclick="openLeadModal(${l.id})">Full Drafts</button>
              </td>
            </tr>
          `).join("")}
        </tbody>
      </table></div>
    </div>
  `;
  jobsRes.jobs.filter((j) => j.status === "running").forEach((j) => runJobTicker(j.id, "writer"));
}

async function runSingleDraft(leadId) {
  try {
    await api(`leads/${leadId}/draft`, { method: "POST", body: JSON.stringify({}) });
    toast("Personalized multi-channel draft saved to D1!");
    go("writer");
  } catch (e) { toast(e.message, true); }
}

async function approveDraft(draftId) {
  try {
    await api(`drafts/${draftId}/approve`, { method: "POST" });
    toast("Draft approved for manual sending!");
    go(currentView);
  } catch (e) { toast(e.message, true); }
}

async function logManualSend(leadId, draftId) {
  try {
    const det = await api(`leads/${leadId}`);
    const draft = det.drafts.find((d) => d.id === draftId) || det.drafts[0];
    await api("messages/send", {
      method: "POST",
      body: JSON.stringify({
        lead_id: leadId,
        draft_id: draft?.id || null,
        channel: det.lead.public_email ? "email" : "contact_form",
        recipient: det.lead.public_email || det.lead.contact_page || det.lead.website,
        subject: draft?.email_subject || "",
        body: draft?.initial_email || "",
      }),
    });
    toast("Manual send logged in Cloudflare D1!");
    go(currentView);
  } catch (e) { toast(e.message, true); }
}

/* ==================== 5. EMPLOYEE 04 — SALES CLOSER ==================== */
async function renderCloser() {
  const [leadsRes, repliesRes] = await Promise.all([api("leads?limit=100"), api("closer/replies")]);
  document.getElementById("viewRoot").innerHTML = `
    <div class="grid-2">
      <div class="card">
        <h3>🤝 Paste Prospect Reply (Employee 04 Closer)</h3>
        <div class="field">
          <label>1. Select Prospect</label>
          <select id="clLead">${leadsRes.leads.map((l) => `<option value="${l.id}">${esc(l.company_name)} (${esc(l.business_type)} · ${esc(l.verification_status)})</option>`).join("")}</select>
        </div>
        <div class="field">
          <label>2. Paste Their Exact Reply</label>
          <textarea id="clReply" rows="4" placeholder="e.g. What are your agency rates for Yahoo Finance? / Send me samples / Not interested, please unsubscribe"></textarea>
        </div>
        <div class="row-flex">
          <button class="primary" onclick="runCloserAnalyze()">⚡ Classify &amp; Generate Option A / B</button>
          <button onclick="openLeadModal(Number(document.getElementById('clLead').value))">View Lead Audit &amp; History</button>
        </div>
      </div>

      <div class="card" id="clResultBox">
        <h3>Closer Response Recommendations</h3>
        <div class="small">Select a prospect, paste their reply, and click Generate. Negative/unsubscribe replies automatically trigger Do-Not-Contact across the entire CRM.</div>
      </div>
    </div>

    <div class="card">
      <div class="card-head"><h2>Recent Processed Replies</h2></div>
      <div class="table-wrap"><table>
        <thead><tr><th>Company</th><th>Classification</th><th>Prospect Reply</th><th>Recommended Option</th><th>Actions</th></tr></thead>
        <tbody>
          ${repliesRes.replies.map((r) => `
            <tr>
              <td><a href="#" onclick="openLeadModal(${r.lead_id});return false"><strong>${esc(r.company_name)}</strong></a></td>
              <td><span class="badge ${["Not interested","Unsubscribe"].includes(r.classification) ? "danger" : "ok"}">${esc(r.classification)}</span></td>
              <td class="small">${esc(r.raw_reply)}</td>
              <td class="small"><strong>Option ${esc(r.recommended_option)}:</strong> ${esc((r.recommended_option === "B" ? r.option_b : r.option_a).slice(0, 140))}...</td>
              <td><button onclick="bookOpportunity(${r.lead_id}, '${esc(r.company_name)}')">📅 Book Meeting</button></td>
            </tr>
          `).join("")}
        </tbody>
      </table></div>
    </div>
  `;
}

async function runCloserAnalyze() {
  const leadId = Number(document.getElementById("clLead").value);
  const rawReply = document.getElementById("clReply").value.trim();
  if (!rawReply) return toast("Paste the prospect reply first.", true);
  try {
    const res = await api("closer/analyze", { method: "POST", body: JSON.stringify({ lead_id: leadId, raw_reply: rawReply }) });
    const r = res.result;
    toast(`Reply classified as '${r.classification}'${r.dnc_applied ? " (Auto-DNC applied)" : ""}`);
    document.getElementById("clResultBox").innerHTML = `
      <div class="card-head">
        <h3>Closer Analysis</h3>
        <span class="badge ${r.dnc_applied ? "danger" : "ok"}">${esc(r.classification)}</span>
      </div>
      <div class="job-box">
        <div class="row-flex" style="justify-content:space-between;margin-bottom:6px">
          <strong style="color:var(--green)">OPTION A (Commercial &amp; Concise) ${r.recommended_option === "A" ? "★ Recommended" : ""}</strong>
          <button class="primary" onclick="navigator.clipboard.writeText(${JSON.stringify(r.option_a)});toast('Copied Option A')">Copy A</button>
        </div>
        <div class="small" style="color:var(--text)">${esc(r.option_a)}</div>
      </div>
      <div class="job-box">
        <div class="row-flex" style="justify-content:space-between;margin-bottom:6px">
          <strong style="color:var(--cyan)">OPTION B (Consultative) ${r.recommended_option === "B" ? "★ Recommended" : ""}</strong>
          <button onclick="navigator.clipboard.writeText(${JSON.stringify(r.option_b)});toast('Copied Option B')">Copy B</button>
        </div>
        <div class="small" style="color:var(--text)">${esc(r.option_b)}</div>
      </div>
      <div class="small"><strong>Why:</strong> ${esc(r.recommendation_reason)}</div>
      ${!r.dnc_applied ? `<div class="row-flex" style="margin-top:10px"><button class="success" onclick="bookOpportunity(${leadId},'Prospect')">📅 Move to Meeting Booked</button></div>` : ""}
    `;
  } catch (e) { toast(e.message, true); }
}

async function bookOpportunity(leadId, name) {
  await api("opportunities", { method: "POST", body: JSON.stringify({ lead_id: leadId, title: `${name} — Editorial Placement`, stage: "meeting_booked", estimated_value_usd: 990 }) });
  toast("15-min meeting & sales opportunity recorded!");
  go("sales");
}

/* ==================== 6. ALL LEADS CRM ==================== */
async function renderLeads(searchOverride = null) {
  const q = searchOverride !== null ? searchOverride : "";
  const data = await api(`leads?limit=150${q ? "&q=" + encodeURIComponent(q) : ""}`);
  document.getElementById("viewRoot").innerHTML = `
    <div class="card">
      <div class="card-head">
        <h2>All Leads (${data.count})</h2>
        <div class="row-flex">
          <input id="lSearch" style="width:220px" value="${esc(q)}" placeholder="Filter company, domain, email..." onkeydown="if(event.key==='Enter')renderLeads(this.value)">
          <select id="bulkStatus" style="width:180px">
            <option value="Approved">Set: Approved</option>
            <option value="Needs review">Set: Needs review</option>
            <option value="Rejected">Set: Rejected</option>
            <option value="Do Not Contact">Set: Do Not Contact</option>
          </select>
          <button onclick="applyBulkStatus()">Apply Bulk</button>
          <a class="btn primary" href="/api/export/leads">⬇️ Export CSV</a>
        </div>
      </div>
      <div class="table-wrap"><table>
        <thead><tr><th><input type="checkbox" onclick="document.querySelectorAll('.lchk').forEach(c=>c.checked=this.checked)"></th><th>ID</th><th>Company</th><th>Track</th><th>Country</th><th>Public Contact</th><th>Score</th><th>Status</th><th>Outreach</th><th>Stage</th><th>Actions</th></tr></thead>
        <tbody>
          ${data.leads.map((l) => `
            <tr>
              <td><input type="checkbox" class="lchk" value="${l.id}"></td>
              <td class="small">${esc(l.lead_uid)}</td>
              <td><a href="#" onclick="openLeadModal(${l.id});return false"><strong>${esc(l.company_name)}</strong></a><div class="small">${esc(l.domain)}</div></td>
              <td><span class="badge info">${esc(l.business_type)}</span></td>
              <td class="small">${esc(l.country)}</td>
              <td class="small">${esc(l.public_email || l.contact_page || "unverified")}</td>
              <td><strong>${l.audit_score}</strong> <span class="small">${esc(l.audit_grade)}</span></td>
              <td><span class="badge ${l.verification_status === "Approved" ? "ok" : l.is_dnc ? "danger" : "warn"}">${esc(l.verification_status)}</span></td>
              <td class="small">${esc(l.outreach_status)}</td>
              <td class="small">${esc(l.sales_stage)}</td>
              <td class="row-flex">
                <button onclick="openLeadModal(${l.id})">Details</button>
                ${!l.is_dnc ? `<button class="danger" onclick="markDnc(${l.id},'${esc(l.company_name)}')">DNC</button>` : ""}
              </td>
            </tr>
          `).join("")}
        </tbody>
      </table></div>
    </div>
  `;
}

async function applyBulkStatus() {
  const ids = [...document.querySelectorAll(".lchk:checked")].map((c) => Number(c.value));
  if (!ids.length) return toast("Select at least one lead.", true);
  const st = document.getElementById("bulkStatus").value;
  if (!confirm(`Update ${ids.length} lead(s) to '${st}'?`)) return;
  await api("leads/bulk-status", { method: "POST", body: JSON.stringify({ ids, verification_status: st }) });
  toast(`Updated ${ids.length} leads to ${st}`);
  renderLeads();
}

async function markDnc(leadId, name) {
  if (!confirm(`Mark ${name} as Do Not Contact? This blocks all future outreach.`)) return;
  await api(`leads/${leadId}/dnc`, { method: "POST", body: JSON.stringify({ reason: "Marked DNC by owner" }) });
  toast(`${name} added to permanent Do-Not-Contact list.`);
  go(currentView);
}

/* ==================== LEAD DETAIL MODAL ==================== */
async function openLeadModal(leadId) {
  const modal = document.getElementById("leadModal");
  const box = document.getElementById("leadModalContent");
  modal.classList.remove("hidden");
  box.innerHTML = `<div class="small">Loading complete CRM history for lead #${leadId}...</div>`;
  try {
    const d = await api(`leads/${leadId}`);
    const l = d.lead;
    box.innerHTML = `
      <div class="card-head">
        <div>
          <h2 style="margin:0">${esc(l.company_name)} <span class="badge info">${esc(l.lead_uid)}</span></h2>
          <div class="small"><a href="${esc(l.website)}" target="_blank">${esc(l.website)}</a> · ${esc(l.business_type)} · ${esc(l.country)} · ${esc(l.industry)}</div>
        </div>
        <div class="row-flex">
          <button onclick="runSingleAudit(${l.id}).then(()=>openLeadModal(${l.id}))">🔍 Re-Audit</button>
          ${!l.is_dnc ? `<button class="danger" onclick="markDnc(${l.id},'${esc(l.company_name)}');closeLeadModal()">🚫 Do Not Contact</button>` : '<span class="badge danger">DO NOT CONTACT</span>'}
          <button onclick="closeLeadModal()">✕ Close</button>
        </div>
      </div>

      <div class="grid-2">
        <div class="job-box">
          <h3>Contacts &amp; Verification</h3>
          <div class="small"><strong>Email:</strong> ${esc(l.public_email || "unverified")}</div>
          <div class="small"><strong>Contact Page:</strong> ${esc(l.contact_page || "unverified")}</div>
          <div class="small"><strong>Decision-Maker:</strong> ${esc(l.decision_maker || "unverified")} ${esc(l.designation)}</div>
          <div class="small"><strong>Source:</strong> <a href="${esc(l.research_source_url)}" target="_blank">${esc(l.research_source_url)}</a></div>
          <div class="small"><strong>Audit Score:</strong> ${l.audit_score}/100 (Grade ${esc(l.audit_grade || "—")}) · <strong>Status:</strong> ${esc(l.verification_status)}</div>
        </div>

        <div class="job-box">
          <h3>Verified Official Social Profiles (${d.socials.length})</h3>
          ${d.socials.length ? d.socials.map((s) => `
            <div class="small" style="margin-bottom:5px">
              <span class="badge ${s.verification_status === "verified" ? "ok" : "warn"}">${esc(s.platform.toUpperCase())}</span>
              <a href="${esc(s.profile_url)}" target="_blank">${esc(s.profile_url)}</a>
              <div class="small">${esc(s.notes)}</div>
            </div>
          `).join("") : '<div class="small">No official social profiles verified yet. Click Re-Audit to scan homepage.</div>'}
        </div>
      </div>

      <div class="grid-2">
        <div class="job-box">
          <h3>Website &amp; SEO Analysis (${(d.websiteAnalyses || []).length} version(s))</h3>
          ${(d.websiteAnalyses && d.websiteAnalyses[0]) ? `
            <div class="small"><strong>HTTP:</strong> ${esc(d.websiteAnalyses[0].http_status)} · <strong>HTTPS:</strong> ${d.websiteAnalyses[0].is_https ? "Yes" : "No"} · <strong>Sitemap:</strong> ${d.websiteAnalyses[0].has_sitemap ? "Yes" : "No"} · <strong>Blog:</strong> ${d.websiteAnalyses[0].has_blog ? "Yes" : "No"}</div>
            <div class="small"><strong>Title:</strong> ${esc(d.websiteAnalyses[0].title_tag || "—")}</div>
            <div class="small"><strong>SEO Summary:</strong> ${esc(d.websiteAnalyses[0].content_quality_note)}</div>
          ` : '<div class="small">No live website analysis recorded yet.</div>'}
          ${(d.backlinkAnalyses && d.backlinkAnalyses[0]) ? `
            <div class="small" style="margin-top:6px"><strong>Backlink Metrics:</strong> ${esc(d.backlinkAnalyses[0].metrics_status)}</div>
            <div class="small"><strong>Commercial Need:</strong> ${esc(d.backlinkAnalyses[0].commercial_need_reason)}</div>
          ` : ""}
        </div>

        <div class="job-box">
          <h3>Auditor Outreach Brief (${(d.outreachBriefs || []).length})</h3>
          ${(d.outreachBriefs && d.outreachBriefs[0]) ? `
            <div class="small"><strong>Observation:</strong> ${esc(d.outreachBriefs[0].website_observation)}</div>
            <div class="small"><strong>GrokxSEO Relevance:</strong> ${esc(d.outreachBriefs[0].grokxseo_relevance)}</div>
            <div class="small"><strong>Target DM:</strong> ${esc(d.outreachBriefs[0].target_decision_maker)} · <strong>Channel:</strong> ${esc(d.outreachBriefs[0].recommended_channel)}</div>
            <div class="small" style="color:var(--amber)"><strong>Do Not Claim:</strong> ${esc(d.outreachBriefs[0].do_not_claim)}</div>
          ` : '<div class="small">Run Employee 02 Auditor to generate an evidence-based outreach brief.</div>'}
        </div>
      </div>

      <div class="job-box">
        <h3>Audit Reports History (${d.audits.length} version(s))</h3>
        ${d.audits.map((a) => `
          <div class="small" style="margin-bottom:8px">
            <strong>v${a.version_num} (${esc(a.audited_at)}):</strong> ${esc(a.score_explanation)}
          </div>
        `).join("") || '<div class="small">No audits yet.</div>'}
        ${d.findings.map((f) => `<div class="small">• <strong>[${esc(f.category)}]</strong> ${esc(f.finding_text)} — <em>${esc(f.benefit_text)}</em></div>`).join("")}
      </div>

      <div class="job-box">
        <h3>Outreach Drafts (${d.drafts.length} version(s))</h3>
        ${d.drafts.slice(0, 2).map((dr) => `
          <div style="border-top:1px dashed var(--border);padding-top:8px;margin-top:8px">
            <div class="row-flex" style="justify-content:space-between">
              <strong class="small">v${dr.version_num} · ${esc(dr.template_type)} · ${dr.word_count} words · <span class="badge ${dr.approval_status === "approved" ? "ok" : "warn"}">${esc(dr.approval_status.toUpperCase())}</span></strong>
              <div class="row-flex">
                ${dr.approval_status === "draft" ? `<button class="success" onclick="approveDraft(${dr.id}).then(()=>openLeadModal(${l.id}))">✓ Approve</button>` : ""}
                <button onclick="navigator.clipboard.writeText(${JSON.stringify(dr.initial_email)});toast('Email copied!')">Copy Email</button>
              </div>
            </div>
            <div class="small" style="margin-top:4px"><strong>Subject:</strong> ${esc(dr.email_subject)}</div>
            <pre style="white-space:pre-wrap;font-size:12px;background:var(--bg);padding:8px;border-radius:6px">${esc(dr.initial_email)}</pre>
            <div class="small"><strong>LinkedIn Connect:</strong> ${esc(dr.linkedin_connect)}</div>
            ${dr.instagram_msg ? `<div class="small"><strong>Instagram:</strong> ${esc(dr.instagram_msg)}</div>` : ""}
            ${dr.facebook_msg ? `<div class="small"><strong>Facebook:</strong> ${esc(dr.facebook_msg)}</div>` : ""}
            ${dr.twitter_msg ? `<div class="small"><strong>X/Twitter:</strong> ${esc(dr.twitter_msg)}</div>` : ""}
            ${dr.short_contact_msg ? `<div class="small"><strong>Contact Form:</strong> ${esc(dr.short_contact_msg)}</div>` : ""}
          </div>
        `).join("") || '<div class="small">No outreach drafts yet.</div>'}
      </div>

      <div class="job-box">
        <h3>Sent Messages (${d.sent.length}) &amp; Replies (${d.replies.length})</h3>
        ${d.sent.map((m) => `<div class="small">📨 <strong>${esc(m.sent_at)}</strong> (${esc(m.channel)}) → ${esc(m.recipient)}: ${esc(m.subject)}</div>`).join("")}
        ${d.replies.map((r) => `<div class="small">💬 <strong>${esc(r.received_at)}</strong> [${esc(r.classification)}]: ${esc(r.raw_reply)}</div>`).join("")}
      </div>
    `;
  } catch (e) { box.innerHTML = `<div class="small" style="color:var(--red)">${esc(e.message)}</div>`; }
}
function closeLeadModal() { document.getElementById("leadModal").classList.add("hidden"); }

/* ==================== 7-14 REMAINING SECTIONS ==================== */
async function renderCampaigns() {
  const data = await api("campaigns");
  document.getElementById("viewRoot").innerHTML = `
    <div class="card">
      <h3>🚀 Create End-to-End Campaign (Lead Hunter → Auditor → Writer)</h3>
      <div class="grid-4">
        <div class="field"><label>Campaign Name *</label><input id="cName" placeholder="e.g. US B2B SaaS Q1 Authority"></div>
        <div class="field"><label>Business Category</label><select id="cType"><option value="mixed">Mixed (Agencies + Direct)</option><option value="agency">Agencies (Wholesale / White-Label)</option><option value="direct">Direct Clients (B2B SaaS / AI / Brands)</option></select></div>
        <div class="field"><label>Country / Region</label><select id="cCountry"><option value="United States">United States</option><option value="United Kingdom">United Kingdom</option><option value="Canada">Canada</option><option value="Australia">Australia</option><option value="Worldwide">Worldwide</option></select></div>
        <div class="field"><label>Industry / Niche</label><input id="cInd" value="Any" placeholder="B2B SaaS, SEO Agency, FinTech, Any"></div>
        <div class="field"><label>Lead Quantity</label><select id="cQty"><option value="20">20 leads</option><option value="50">50 leads</option><option value="100">100 leads</option><option value="custom">Custom...</option></select></div>
        <div class="field"><label>Custom Qty</label><input id="cCustomQty" type="number" min="1" max="200" value="25"></div>
        <div class="field"><label>Min Qualification Score</label><input id="cMinScore" type="number" min="50" max="95" value="75"></div>
        <div class="field"><label>Daily Manual Send Cap</label><input id="cLimit" type="number" min="1" max="50" value="15"></div>
      </div>
      <button class="primary" onclick="createCampaign()">+ Create Campaign</button>
    </div>
    <div class="card">
      <div class="card-head"><h2>Campaign Control Center</h2><a class="btn" href="/api/export/campaigns">⬇️ Export Campaigns CSV</a></div>
      <div class="table-wrap"><table><thead><tr><th>Campaign</th><th>Target</th><th>Requested</th><th>Discovered</th><th>Analysed</th><th>Audited</th><th>Approved</th><th>Drafts</th><th>Status</th><th>Controls</th></tr></thead><tbody>
        ${data.campaigns.map((c) => `
          <tr>
            <td><strong>${esc(c.name)}</strong><div class="small">${esc(c.country)} · ${esc(c.industry)} · Min ${c.min_score || 70}</div></td>
            <td><span class="badge info">${esc(c.target_type)}</span></td>
            <td>${c.requested_qty || 20}</td>
            <td>${c.discovered_qty || 0}</td>
            <td>${c.analyzed_qty || 0}</td>
            <td>${c.audited_qty || 0}</td>
            <td style="color:var(--green)"><strong>${c.approved_qty || 0}</strong></td>
            <td>${c.drafted_qty || 0}</td>
            <td><span class="badge ${c.status === "active" ? "ok" : "warn"}">${esc(c.status.toUpperCase())}</span></td>
            <td class="row-flex">
              <button class="primary" onclick="campaignControl(${c.id},'start')">▶ Start</button>
              <button class="warn" onclick="campaignControl(${c.id},'pause')">⏸ Pause</button>
              <button class="danger" onclick="campaignControl(${c.id},'stop')">⏹ Stop</button>
            </td>
          </tr>
        `).join("") || '<tr><td colspan="10" class="small">No operational campaigns yet. Create one above to launch your first real batch.</td></tr>'}
      </tbody></table></div>
    </div>
  `;
}
async function createCampaign() {
  const name = document.getElementById("cName").value.trim();
  if (!name) return toast("Enter a campaign name.", true);
  const qtySel = document.getElementById("cQty").value;
  const qty = qtySel === "custom" ? Number(document.getElementById("cCustomQty").value || 20) : Number(qtySel);
  await api("campaigns", {
    method: "POST",
    body: JSON.stringify({
      name,
      target_type: document.getElementById("cType").value,
      country: document.getElementById("cCountry").value,
      industry: document.getElementById("cInd").value.trim() || "Any",
      requested_qty: qty,
      min_score: Number(document.getElementById("cMinScore").value || 75),
      daily_limit: Number(document.getElementById("cLimit").value || 15),
    }),
  });
  toast("Campaign created! Click ▶ Start to launch.");
  renderCampaigns();
}
async function campaignControl(cid, action) {
  const res = await api(`campaigns/${cid}/${action}`, { method: "POST" });
  toast(`Campaign #${cid} → ${action.toUpperCase()}`);
  if (action === "start" && res.job) {
    runJobTicker(res.job.id, "hunter");
    go("hunter");
  } else {
    renderCampaigns();
  }
}

async function renderPipeline() {
  const data = await api("leads?limit=100");
  document.getElementById("viewRoot").innerHTML = `
    <div class="card">
      <div class="card-head"><h2>📨 Classic 9-Column Outreach Sheet &amp; Pipeline</h2><a class="btn primary" href="/api/export/leads">⬇️ Export Excel CSV</a></div>
      <div class="table-wrap"><table>
        <thead><tr><th>Business</th><th>Type</th><th>Website</th><th>Contact (public)</th><th>Score &amp; Finding</th><th>Message Preview</th><th>Sent?</th><th>Reply / Stage</th><th>Call</th></tr></thead>
        <tbody>
          ${data.leads.map((l) => `
            <tr>
              <td><a href="#" onclick="openLeadModal(${l.id});return false"><strong>${esc(l.company_name)}</strong></a></td>
              <td class="small">${esc(l.business_type)}</td>
              <td class="small"><a href="${esc(l.website)}" target="_blank">${esc(l.domain)}</a></td>
              <td class="small">${esc(l.public_email || l.contact_page || "unverified")}</td>
              <td class="small"><strong>${l.audit_score}/100</strong> · ${esc(l.latest_finding || "—")}</td>
              <td class="small">${esc((l.latest_email_preview || "No draft yet").slice(0, 95))}</td>
              <td>${l.outreach_status === "sent" || l.outreach_status === "replied" ? "✅ Yes" : "No"}</td>
              <td class="small">${esc(l.sales_stage)}</td>
              <td>${["meeting_booked","proposal","won"].includes(l.sales_stage) ? "✅ Yes" : "No"}</td>
            </tr>
          `).join("")}
        </tbody>
      </table></div>
    </div>
  `;
}

async function renderSales() {
  const [opps, ords, leadsRes] = await Promise.all([api("opportunities"), api("orders"), api("leads?limit=100")]);
  document.getElementById("viewRoot").innerHTML = `
    <div class="grid-2">
      <div class="card">
        <h3>Record Closed Order</h3>
        <div class="field"><label>Lead</label><select id="ordLead">${leadsRes.leads.map((l) => `<option value="${l.id}">${esc(l.company_name)}</option>`).join("")}</select></div>
        <div class="field"><label>Service</label><input id="ordSvc" value="High-Authority Editorial Placement"></div>
        <div class="field"><label>Confirmed Amount (USD)</label><input id="ordAmt" type="number" value="990"></div>
        <button class="success" onclick="recordOrder()">💰 Record Confirmed Order</button>
      </div>
      <div class="card">
        <h3>Sales Opportunities (${opps.opportunities.length})</h3>
        <div class="table-wrap"><table><thead><tr><th>Company</th><th>Stage</th><th>Est. Value</th></tr></thead><tbody>
          ${opps.opportunities.map((o) => `<tr><td>${esc(o.company_name)}</td><td><span class="badge ok">${esc(o.stage)}</span></td><td>$${Number(o.estimated_value_usd).toLocaleString()}</td></tr>`).join("") || '<tr><td colspan="3" class="small">No opportunities yet.</td></tr>'}
        </tbody></table></div>
      </div>
    </div>
    <div class="card">
      <div class="card-head"><h2>Confirmed Orders (${ords.orders.length})</h2><a class="btn" href="/api/export/sales">⬇️ Export Sales CSV</a></div>
      <div class="table-wrap"><table><thead><tr><th>Order Ref</th><th>Company</th><th>Service</th><th>Amount</th><th>Status</th><th>Closed At</th></tr></thead><tbody>
        ${ords.orders.map((o) => `<tr><td><strong>${esc(o.order_ref)}</strong></td><td>${esc(o.company_name)}</td><td>${esc(o.service_type)}</td><td><strong>$${Number(o.amount_usd).toLocaleString()}</strong></td><td><span class="badge ok">${esc(o.status)}</span></td><td class="small">${esc(o.closed_at)}</td></tr>`).join("") || '<tr><td colspan="6" class="small">No orders recorded yet.</td></tr>'}
      </tbody></table></div>
    </div>
  `;
}
async function recordOrder() {
  await api("orders", { method: "POST", body: JSON.stringify({ lead_id: Number(document.getElementById("ordLead").value), service_type: document.getElementById("ordSvc").value.trim(), amount_usd: Number(document.getElementById("ordAmt").value) }) });
  toast("Order recorded in D1! Analytics updated.");
  renderSales();
}

async function renderAnalytics() {
  const a = await api("analytics");
  document.getElementById("viewRoot").innerHTML = `
    <div class="grid-2">
      <div class="card"><h3>🎯 Employee 01 — Lead Hunter (Measured)</h3>
        <div class="small">Leads Discovered: <strong>${a.hunter.leads_discovered}</strong></div>
        <div class="small">Valid Businesses: <strong>${a.hunter.valid_businesses}</strong></div>
        <div class="small">Duplicates / DNC Skipped: <strong>${a.hunter.duplicates_skipped}</strong></div>
        <div class="small">Verified Contacts: <strong>${a.hunter.verified_contacts}</strong></div>
        <div class="small">Qualified Leads: <strong>${a.hunter.qualified_leads}</strong></div>
      </div>
      <div class="card"><h3>🔍 Employee 02 — Commercial Auditor (Measured)</h3>
        <div class="small">Audits Completed: <strong>${a.auditor.audits_completed}</strong></div>
        <div class="small">Approved Leads: <strong>${a.auditor.approved_count}</strong> · Rejected: <strong>${a.auditor.rejected_count}</strong></div>
        <div class="small">Average Audit Score: <strong>${a.auditor.avg_audit_score} / 100</strong></div>
        <div class="small">Verified Evidence Findings: <strong>${a.auditor.verified_findings}</strong></div>
        <div class="small">Verified Social Profiles: <strong>${a.auditor.verified_socials}</strong></div>
      </div>
      <div class="card"><h3>✍️ Employee 03 — Outreach Writer (Measured)</h3>
        <div class="small">Drafts Generated: <strong>${a.writer.drafts_generated}</strong></div>
        <div class="small">Drafts Approved: <strong>${a.writer.drafts_approved}</strong> · Rejected: <strong>${a.writer.drafts_rejected}</strong></div>
        <div class="small">Messages Sent After Approval: <strong>${a.writer.messages_sent}</strong></div>
      </div>
      <div class="card"><h3>🤝 Employee 04 — Sales Closer (Measured)</h3>
        <div class="small">Replies Processed: <strong>${a.closer.replies_processed}</strong> (Positive: <strong>${a.closer.positive_replies}</strong>)</div>
        <div class="small">Meetings Booked: <strong>${a.closer.meetings_booked}</strong> · Opportunities: <strong>${a.closer.opportunities_created}</strong></div>
        <div class="small">Deals Closed: <strong>${a.closer.deals_closed}</strong> · Revenue: <strong>$${Number(a.closer.revenue_usd || 0).toLocaleString()}</strong></div>
      </div>
    </div>
  `;
}

async function renderActivity() {
  const data = await api("activity?limit=120");
  document.getElementById("viewRoot").innerHTML = `
    <div class="card">
      <h2>Immutable Activity Log (${data.logs.length})</h2>
      <div class="table-wrap"><table><thead><tr><th>Timestamp</th><th>Actor</th><th>Action</th><th>Entity</th></tr></thead><tbody>
        ${data.logs.map((l) => `<tr><td class="small">${esc(l.created_at)}</td><td><span class="badge info">${esc(l.actor_name)}</span></td><td>${esc(l.action)}</td><td class="small">${esc(l.entity_type)} #${esc(l.entity_id)}</td></tr>`).join("")}
      </tbody></table></div>
    </div>
  `;
}

async function renderDatabase() {
  const dnc = await api("dnc");
  document.getElementById("viewRoot").innerHTML = `
    <div class="grid-2">
      <div class="card">
        <h3>⬇️ Export &amp; Full D1 Backup (Excel-Compatible CSV &amp; JSON)</h3>
        <div class="row-flex" style="margin-top:10px">
          <a class="btn primary" href="/api/export/leads">Leads CSV</a>
          <a class="btn" href="/api/export/audits">Audits CSV</a>
          <a class="btn" href="/api/export/outreach">Outreach CSV</a>
          <a class="btn" href="/api/export/sales">Sales CSV</a>
          <a class="btn" href="/api/export/campaigns">Campaigns CSV</a>
          <a class="btn" href="/api/export/performance">Jobs Performance CSV</a>
          <a class="btn success" href="/api/export/backup_json">🗄️ Full D1 JSON Backup</a>
        </div>
      </div>
      <div class="card">
        <h3>⬆️ Import Leads from CSV (Duplicate &amp; DNC Protected)</h3>
        <textarea id="csvPaste" rows="4" placeholder="company_name,website,business_type,country,industry,public_email&#10;Example Agency,https://exampleagency.com,agency,United States,SEO,hello@exampleagency.com"></textarea>
        <button class="primary" style="margin-top:8px" onclick="importCsv()">Import CSV into D1</button>
      </div>
    </div>
    <div class="card">
      <h3>🚫 Permanent Do-Not-Contact Suppression List (${dnc.records.length})</h3>
      <div class="table-wrap"><table><thead><tr><th>Domain</th><th>Email</th><th>Company</th><th>Reason</th><th>Added</th></tr></thead><tbody>
        ${dnc.records.map((r) => `<tr><td><strong>${esc(r.domain)}</strong></td><td class="small">${esc(r.email || "—")}</td><td>${esc(r.company_name)}</td><td class="small">${esc(r.reason)}</td><td class="small">${esc(r.added_at)}</td></tr>`).join("") || '<tr><td colspan="5" class="small">No Do-Not-Contact records yet.</td></tr>'}
      </tbody></table></div>
    </div>
  `;
}
async function importCsv() {
  const csv = document.getElementById("csvPaste").value.trim();
  if (!csv) return toast("Paste CSV text first.", true);
  const res = await api("import/csv", { method: "POST", body: JSON.stringify({ csv }) });
  toast(`Imported ${res.imported} leads (${res.duplicates} duplicates, ${res.dnc_skipped} DNC skipped)`);
  renderDatabase();
}

async function renderIntegrations() {
  const data = await api("integrations");
  document.getElementById("viewRoot").innerHTML = `
    <div class="card">
      <h2>API &amp; Infrastructure Integrations (Live Status)</h2>
      <p class="small">API keys are stored exclusively in Cloudflare Workers encrypted secrets — never in GitHub or browser code.</p>
      <div class="table-wrap"><table><thead><tr><th>Integration</th><th>Category</th><th>Status</th><th>Details</th></tr></thead><tbody>
        ${data.integrations.map((i) => `<tr><td><strong>${esc(i.label)}</strong></td><td>${esc(i.category)}</td><td><span class="badge ${i.configured ? "ok" : "warn"}">${i.configured ? "CONNECTED" : "NOT CONFIGURED"}</span></td><td class="small">${esc(i.status)}</td></tr>`).join("")}
      </tbody></table></div>
    </div>
  `;
}

async function renderSettings() {
  const [setRes, prRes] = await Promise.all([api("settings"), api("prompts")]);
  const limit = setRes.settings.daily_manual_send_limit?.limit || 15;
  document.getElementById("viewRoot").innerHTML = `
    <div class="card">
      <h3>Outreach Safety Settings</h3>
      <div class="row-flex">
        <label class="small">Daily Manual Send Limit (Recommended 10–15):</label>
        <input id="setLimit" type="number" min="1" max="100" value="${limit}" style="width:100px">
        <button class="primary" onclick="saveSettings()">Save Limit</button>
      </div>
    </div>
    <div class="card">
      <h2>AI Employee System Prompts (Versioned)</h2>
      ${prRes.employees.map((e) => {
        const vers = prRes.versions.filter((v) => v.employee_key === e.employee_key);
        const active = vers.find((v) => v.version_num === e.active_prompt_version) || vers[0];
        return `
          <div class="job-box">
            <div class="card-head">
              <strong>${esc(e.display_name)} (Active: v${e.active_prompt_version})</strong>
              <div class="row-flex">
                <select id="pv-${e.employee_key}" style="width:140px">${vers.map((v) => `<option value="${v.version_num}" ${v.version_num === e.active_prompt_version ? "selected" : ""}>v${v.version_num}</option>`).join("")}</select>
                <button onclick="restorePrompt('${e.employee_key}')">Restore Selected</button>
              </div>
            </div>
            <textarea id="pt-${e.employee_key}" rows="4">${esc(active?.prompt_text || "")}</textarea>
            <div class="row-flex" style="margin-top:8px">
              <input id="pn-${e.employee_key}" placeholder="Change note..." style="max-width:300px">
              <button class="primary" onclick="savePromptVersion('${e.employee_key}')">Save New Version</button>
            </div>
          </div>
        `;
      }).join("")}
    </div>
  `;
}
async function saveSettings() {
  await api("settings", { method: "PATCH", body: JSON.stringify({ daily_manual_send_limit: { limit: Number(document.getElementById("setLimit").value || 15), recommended_min: 10, recommended_max: 15 } }) });
  toast("Settings saved to Cloudflare D1!");
}
async function savePromptVersion(emp) {
  await api(`prompts/${emp}/version`, { method: "POST", body: JSON.stringify({ prompt_text: document.getElementById(`pt-${emp}`).value, change_note: document.getElementById(`pn-${emp}`).value }) });
  toast(`Saved new prompt version for ${emp}!`);
  renderSettings();
}
async function restorePrompt(emp) {
  const v = Number(document.getElementById(`pv-${emp}`).value);
  await api(`prompts/${emp}/restore`, { method: "POST", body: JSON.stringify({ version_num: v }) });
  toast(`Restored ${emp} to prompt v${v}!`);
  renderSettings();
}

initAuth();
