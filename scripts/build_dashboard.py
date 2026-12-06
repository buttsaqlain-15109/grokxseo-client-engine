#!/usr/bin/env python3
"""
Builds the full 4-AI-Employee interactive Client Engine dashboard
(dashboard/index.html + root index.html) based strictly on the
'0 clients se 4 AI employees tak' guide, tailored for https://us.grokxseo.online/.

All 4 employees work interactively in-browser:
  01 Lead Hunter  — Niche prompt builder, add/import leads, filter & verify
  02 Auditor      — Live checklist, Problem 1 & 2 editor, PageSpeed/site links, unverified guard
  03 Writer       — 4-line formula, English/Hinglish auto-drafter, <=60-word counter, 10-15/day safety meter
  04 Closer       — Interactive reply classifier -> Option A & B + recommendation + suppression on "No"
  + Sheet Tracker (exact 9 columns from guide + Copy for Google Sheets + CSV export)
  + Setup / Prompts (1-click copy for Claude Project)
"""

import json
from pathlib import Path

BASE = Path("/Users/muhammadsaqlain/Desktop/GrokxSEO employee ")
DATA_PATH = BASE / "data" / "batch1_final_20.json"
OUT_DASH = BASE / "dashboard" / "index.html"
OUT_ROOT = BASE / "index.html"

HTML_TEMPLATE = r"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>GrokXSeo Client Engine — 4 AI Employees</title>
<style>
  :root {
    --bg: #090b14;
    --card: #121528;
    --card2: #171c36;
    --input: #0c0f1f;
    --border: #252c4d;
    --text: #eef1ff;
    --muted: #9aa3c7;
    --cyan: #38bdf8;
    --indigo: #818cf8;
    --pink: #f472b6;
    --amber: #fbbf24;
    --green: #34d399;
    --red: #f87171;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif;
    background: radial-gradient(circle at top right, #1e1645 0%, var(--bg) 45%);
    color: var(--text); line-height: 1.5; min-height: 100vh;
  }
  .wrap { max-width: 1320px; margin: 0 auto; padding: 24px 18px 64px; }
  header {
    display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end;
    gap: 16px; border-bottom: 1px solid var(--border); padding-bottom: 18px; margin-bottom: 18px;
  }
  .eyebrow { color: var(--cyan); font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase; font-weight: 700; }
  h1 { margin: 4px 0; font-size: 26px; letter-spacing: -0.02em; }
  .sub { color: var(--muted); font-size: 13.5px; margin: 0; }
  .sub a { color: var(--cyan); text-decoration: none; }

  /* 4 Employee Cards Nav */
  .emp-nav { display: grid; grid-template-columns: repeat(auto-fit, minmax(175px, 1fr)); gap: 10px; margin-bottom: 18px; }
  .emp-btn {
    text-align: left; padding: 13px 14px; border-radius: 12px; background: var(--card);
    border: 1px solid var(--border); color: var(--text); cursor: pointer; transition: all .15s;
  }
  .emp-btn:hover { transform: translateY(-1px); border-color: var(--cyan); }
  .emp-btn.active { background: var(--card2); box-shadow: 0 0 0 1px var(--cyan); border-color: var(--cyan); }
  .emp-num { font-size: 11px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; margin-bottom: 3px; }
  .c1 { color: var(--cyan); } .c2 { color: var(--indigo); } .c3 { color: var(--pink); } .c4 { color: var(--amber); } .c5 { color: var(--green); }
  .emp-title { font-size: 15px; font-weight: 700; }
  .emp-desc { font-size: 11.5px; color: var(--muted); margin-top: 2px; }

  .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; margin-bottom: 16px; }
  .stat { background: var(--card); border: 1px solid var(--border); border-radius: 11px; padding: 12px 14px; }
  .stat-label { font-size: 11px; color: var(--muted); text-transform: uppercase; letter-spacing: 0.06em; }
  .stat-val { font-size: 23px; font-weight: 700; margin-top: 2px; }
  .stat-note { font-size: 11.5px; color: var(--muted); }

  .safety-bar {
    background: rgba(56, 189, 248, 0.08); border: 1px solid rgba(56, 189, 248, 0.25);
    border-radius: 10px; padding: 10px 14px; font-size: 12.5px; color: #dbeafe; margin-bottom: 18px;
    display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px;
  }
  .meter { display: inline-flex; align-items: center; gap: 8px; font-weight: 600; }
  .meter-bar { width: 110px; height: 8px; background: #1e293b; border-radius: 99px; overflow: hidden; }
  .meter-fill { height: 100%; background: var(--green); transition: width .2s; }

  .panel { display: none; }
  .panel.active { display: block; }

  button, .btn {
    background: var(--card2); color: var(--text); border: 1px solid var(--border);
    padding: 8px 13px; border-radius: 8px; font-size: 12.5px; font-weight: 600; cursor: pointer;
    transition: all .15s; text-decoration: none; display: inline-flex; align-items: center; gap: 6px;
  }
  button:hover, .btn:hover { border-color: var(--cyan); }
  button.primary { background: linear-gradient(135deg, #0ea5e9, #6366f1); border: none; color: #fff; }
  button.danger { border-color: rgba(248,113,113,.4); color: var(--red); }
  button.copied { background: #065f46 !important; border-color: var(--green) !important; color: #ecfdf5 !important; }

  input, select, textarea {
    background: var(--input); color: var(--text); border: 1px solid var(--border);
    border-radius: 8px; padding: 8px 11px; font-size: 13px; font-family: inherit;
  }
  input:focus, select:focus, textarea:focus { outline: none; border-color: var(--cyan); }

  .card { background: var(--card); border: 1px solid var(--border); border-radius: 13px; padding: 16px; margin-bottom: 14px; }
  .card h2 { margin: 0 0 8px; font-size: 17px; }
  .card h3 { margin: 0 0 8px; font-size: 15px; color: var(--cyan); }
  .row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
  @media (max-width: 900px) { .row-2 { grid-template-columns: 1fr; } }
  .form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 10px; margin-bottom: 10px; }
  .toolbar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-bottom: 14px; }
  .toolbar .right { margin-left: auto; display: flex; gap: 8px; flex-wrap: wrap; }

  .badge {
    font-size: 11px; padding: 2px 8px; border-radius: 999px; font-weight: 600;
    background: var(--card2); border: 1px solid var(--border); color: var(--muted); display: inline-block;
  }
  .badge.ok { color: var(--green); border-color: rgba(52,211,153,.35); }
  .badge.gap { color: var(--amber); border-color: rgba(251,191,36,.35); }
  .badge.email { color: var(--cyan); border-color: rgba(56,189,248,.35); }
  .badge.dnc { color: var(--red); border-color: rgba(248,113,113,.4); }

  .lead-card {
    background: var(--card); border: 1px solid var(--border); border-radius: 13px; padding: 15px;
    margin-bottom: 12px; display: grid; grid-template-columns: 1.05fr 1.35fr; gap: 16px;
  }
  @media (max-width: 900px) { .lead-card { grid-template-columns: 1fr; } }
  .lead-card.sent-card { border-color: rgba(52,211,153,.35); }
  .lead-card.dnc-card { opacity: 0.58; border-color: rgba(248,113,113,.35); }

  .table-wrap { overflow-x: auto; border: 1px solid var(--border); border-radius: 12px; }
  table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
  th, td { text-align: left; padding: 10px 11px; border-bottom: 1px solid var(--border); vertical-align: top; }
  th { background: var(--card2); color: var(--cyan); font-weight: 700; position: sticky; top: 0; white-space: nowrap; }
  tr:hover td { background: rgba(255,255,255,0.02); }
  td a { color: var(--cyan); text-decoration: none; }

  pre.prompt {
    background: var(--input); border: 1px solid var(--border); border-radius: 10px;
    padding: 12px; font-size: 12.5px; white-space: pre-wrap; color: #dbeafe; margin: 8px 0;
  }
  .opt-box { background: var(--input); border: 1px solid var(--border); border-radius: 10px; padding: 12px; margin-bottom: 10px; }
  .opt-head { display: flex; justify-content: space-between; align-items: center; font-size: 11.5px; font-weight: 700; text-transform: uppercase; letter-spacing: .06em; margin-bottom: 6px; }
  .small { font-size: 12px; color: var(--muted); }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div>
      <div class="eyebrow">0 Clients se 4 AI Employees Tak · Client Engine</div>
      <h1>GrokXSeo — 4 AI Employees Control Center</h1>
      <p class="sub">High-Authority Publications &amp; Digital PR for <a href="https://us.grokxseo.online/" target="_blank">us.grokxseo.online</a> · Human-in-the-loop (Read → Edit → Send)</p>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <button onclick="copyForGoogleSheets(this)">📋 Copy for Google Sheets</button>
      <button onclick="exportCSV()" class="primary">⬇️ Export CSV</button>
    </div>
  </header>

  <!-- 4 AI Employees + Sheet + Setup -->
  <div class="emp-nav">
    <button class="emp-btn" id="nav-hunter" onclick="openTab('hunter')">
      <div class="emp-num c1">01 · Employee</div>
      <div class="emp-title">🎯 Lead Hunter</div>
      <div class="emp-desc">Find &amp; add 20 niche targets</div>
    </button>
    <button class="emp-btn" id="nav-auditor" onclick="openTab('auditor')">
      <div class="emp-num c2">02 · Employee</div>
      <div class="emp-title">🔍 Auditor</div>
      <div class="emp-desc">2 verified problems + benefits</div>
    </button>
    <button class="emp-btn active" id="nav-writer" onclick="openTab('writer')">
      <div class="emp-num c3">03 · Employee</div>
      <div class="emp-title">✍️ Writer</div>
      <div class="emp-desc">&lt;60-word personalized outreach</div>
    </button>
    <button class="emp-btn" id="nav-closer" onclick="openTab('closer')">
      <div class="emp-num c4">04 · Employee ⭐</div>
      <div class="emp-title">🤝 Closer</div>
      <div class="emp-desc">Reply → 2 options → 15-min call</div>
    </button>
    <button class="emp-btn" id="nav-sheet" onclick="openTab('sheet')">
      <div class="emp-num c5">Tracker</div>
      <div class="emp-title">📊 Sheet View</div>
      <div class="emp-desc">Exact 9-column Google Sheet</div>
    </button>
    <button class="emp-btn" id="nav-setup" onclick="openTab('setup')">
      <div class="emp-num" style="color:var(--muted)">Claude Project</div>
      <div class="emp-title">⚙️ Prompts &amp; Rules</div>
      <div class="emp-desc">1-click paste into Claude</div>
    </button>
  </div>

  <!-- Live Pipeline Stats -->
  <div class="stats">
    <div class="stat"><div class="stat-label">Total Leads</div><div class="stat-val" id="sTotal">0</div><div class="stat-note" id="sVerified">0 live-verified</div></div>
    <div class="stat"><div class="stat-label">Direct Emails</div><div class="stat-val" id="sEmails">0</div><div class="stat-note">Public business contacts</div></div>
    <div class="stat"><div class="stat-label">Sent</div><div class="stat-val" id="sSent">0</div><div class="stat-note">Daily cap: 10–15/day</div></div>
    <div class="stat"><div class="stat-label">Replies</div><div class="stat-val" id="sReplies">0</div><div class="stat-note">Handle in 04 Closer</div></div>
    <div class="stat"><div class="stat-label">Calls Booked</div><div class="stat-val" id="sCalls">0</div><div class="stat-note">15-min strategy calls</div></div>
  </div>

  <!-- Guide Safety Bar -->
  <div class="safety-bar">
    <div><strong>Guide Rules:</strong> 10–15 hand-sent messages/day · Public business contacts only (working hours) · "No" = Do Not Contact · Verify every fact.</div>
    <div class="meter">
      <span id="dailyCapText">Sent: 0 / 15</span>
      <div class="meter-bar"><div class="meter-fill" id="dailyCapFill" style="width:0%"></div></div>
    </div>
  </div>

  <!-- ==================== 01 LEAD HUNTER ==================== -->
  <section id="tab-hunter" class="panel">
    <div class="row-2">
      <div class="card">
        <h3>🎯 Add New Lead (Manual or Batch)</h3>
        <div class="form-grid">
          <input id="hBiz" placeholder="Business Name *">
          <input id="hType" placeholder="Type / Niche (e.g. B2B SaaS, SEO Agency)">
          <input id="hWeb" placeholder="Website URL (https://...)">
          <input id="hContact" placeholder="Public Contact (email or contact URL)">
          <input id="hSource" placeholder="Source Link (YC, Clutch, LinkedIn...)">
          <input id="hWhy" placeholder="Why good lead (1 line)">
        </div>
        <button class="primary" onclick="addLead()">+ Add to Pipeline</button>
        <span class="small" style="margin-left:10px">Automatically checks for duplicate domains &amp; Do-Not-Contact list.</span>
      </div>

      <div class="card">
        <h3>⚡ Generate Claude Lead Hunter Prompt (1 Niche / Batch)</h3>
        <div class="form-grid">
          <input id="pRegion" value="United States" placeholder="Region / City">
          <select id="pNiche">
            <option value="Seed/Series A B2B SaaS & AI startups">Seed/Series A B2B SaaS &amp; AI Startups</option>
            <option value="boutique SEO & link-building agencies (white-label buyers)">Boutique SEO &amp; Digital PR Agencies (White-Label)</option>
            <option value="FinTech & HealthTech startups scaling trust">FinTech &amp; HealthTech Startups</option>
            <option value="US immigration law firms (O-1 / EB-1A visa media evidence)">US Immigration Law Firms (O-1 / EB-1A)</option>
          </select>
        </div>
        <button onclick="copyHunterPrompt(this)" class="primary">📋 Copy Ready Lead Hunter Prompt</button>
        <p class="small" style="margin-top:8px">Paste into your Claude Project, then add or audit the returned 20 businesses right here.</p>
      </div>
    </div>

    <div class="card">
      <div class="toolbar">
        <h3 style="margin:0">Hunted Leads Pipeline (<span id="hCount">0</span>)</h3>
        <div class="right">
          <input id="hSearch" placeholder="Search leads..." oninput="renderHunter()">
        </div>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>#</th><th>Business</th><th>Type</th><th>Website</th><th>Public Contact</th><th>Status</th><th>Action</th></tr></thead>
          <tbody id="hunterBody"></tbody>
        </table>
      </div>
    </div>
  </section>

  <!-- ==================== 02 AUDITOR ==================== -->
  <section id="tab-auditor" class="panel">
    <div class="toolbar">
      <div class="small">Rule #1 &amp; #2: Check each live website &amp; record ONLY 2 real, verified problems + 1-line benefit. Mark <code>unverified</code> if unable to check.</div>
      <div class="right">
        <button onclick="copyAuditorPrompt(this)">📋 Copy Auditor Prompt for Unaudited Leads</button>
      </div>
    </div>
    <div id="auditorList"></div>
  </section>

  <!-- ==================== 03 WRITER ==================== -->
  <section id="tab-writer" class="panel active">
    <div class="toolbar">
      <button class="btn" onclick="setWriterFilter('all')" id="wf-all">All</button>
      <button class="btn" onclick="setWriterFilter('email')" id="wf-email">Direct Email</button>
      <button class="btn" onclick="setWriterFilter('unsent')" id="wf-unsent">Not Sent</button>
      <button class="btn" onclick="setWriterFilter('sent')" id="wf-sent">Sent</button>
      <button class="btn" onclick="setWriterFilter('replied')" id="wf-replied">Replied</button>
      <div class="right">
        <select id="writerLang" title="Auto-draft language">
          <option value="en">Auto-Draft: English (US/Global)</option>
          <option value="hinglish">Auto-Draft: Hinglish (Guide Style)</option>
        </select>
        <input id="wSearch" placeholder="Search business, email..." oninput="renderWriter()">
      </div>
    </div>
    <div id="writerList"></div>
  </section>

  <!-- ==================== 04 CLOSER ==================== -->
  <section id="tab-closer" class="panel">
    <div class="row-2">
      <div class="card">
        <h3>🤝 04 Closer — Paste Prospect Reply</h3>
        <div style="display:flex;flex-direction:column;gap:10px">
          <label class="small">1. Select Lead (auto-loads their audited problems &amp; original message)</label>
          <select id="closerLead" onchange="loadCloserContext()"></select>
          <div id="closerContextBox" class="small" style="background:var(--input);padding:10px;border-radius:8px;border:1px solid var(--border)"></div>
          <label class="small">2. Paste their exact reply below:</label>
          <textarea id="closerReplyInput" rows="4" placeholder="e.g. Thanks, how much does Yahoo Finance or Forbes cost? / Send me your outlet list / Not interested right now"></textarea>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="primary" onclick="runCloser()">⚡ Generate 2 Reply Options</button>
            <button onclick="copyCloserClaudePrompt(this)">📋 Copy Closer Prompt for Claude</button>
          </div>
        </div>
      </div>

      <div class="card" id="closerOutputCard">
        <h3>Suggested Replies (Goal: 15-Min Strategy Call)</h3>
        <div id="closerOutput" class="small">Select a lead, paste their reply on the left, and click <strong>Generate 2 Reply Options</strong>. The Closer will classify the reply, give Option A &amp; Option B, explain which is better, and automatically mark "No" replies as Do Not Contact.</div>
      </div>
    </div>
  </section>

  <!-- ==================== SHEET TRACKER ==================== -->
  <section id="tab-sheet" class="panel">
    <div class="card">
      <div class="toolbar">
        <h3 style="margin:0">📊 Exact 9-Column Google Sheet Tracker</h3>
        <div class="right">
          <button onclick="copyForGoogleSheets(this)" class="primary">📋 Copy Table (Paste into Google Sheets)</button>
          <button onclick="exportCSV()">⬇️ Download CSV</button>
        </div>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Business</th><th>Type</th><th>Website</th><th>Contact (public)</th>
              <th>Problems</th><th>Message</th><th>Sent?</th><th>Reply</th><th>Call</th>
            </tr>
          </thead>
          <tbody id="sheetBody"></tbody>
        </table>
      </div>
    </div>
  </section>

  <!-- ==================== SETUP / PROMPTS ==================== -->
  <section id="tab-setup" class="panel">
    <div class="card">
      <div class="toolbar">
        <h3 style="margin:0">Master Claude Project Instructions (Paste Once)</h3>
        <div class="right"><button class="primary" onclick="copyText(this, document.getElementById('masterPrompt').textContent)">Copy Instructions</button></div>
      </div>
      <pre class="prompt" id="masterPrompt">You are my 4-member AI sales team for my Digital PR &amp; High-Authority Publications agency:
Lead Hunter, Auditor, Writer, Closer.

My details:
- Website: https://us.grokxseo.online/
- Service: Guaranteed high-authority editorial publications on 2,125+ vetted high-DA/DR outlets (Yahoo Finance, AP News, Business Insider, Forbes, Bloomberg, and 1,591+ AI/LLM-cited outlets) with 100% editorial sign-off, 48–72h turnaround on wires (3–5 days Tier-1), and 90-day money-back SLA.
- Target Market: United States &amp; Global (English-speaking)
- Ideal Client (one niche per batch): Seed/Series A B2B SaaS &amp; AI startups, boutique SEO/PR agencies (white-label), high-ticket founders, immigration attorneys (O-1/EB-1A).
- Price Range: Starter outlets from $19 | Single Tier-1 (Yahoo Finance/AP) $990 | Rankings Retainer $1,500/mo | Logos Retainer $3,000/mo | White-label agency pricing available.
- Contact: https://us.grokxseo.online/ | WhatsApp: +44 7311 127725

Rules (mandatory for every role):
1. Use ONLY real, public, verified info. Write "unverified" if you cannot verify.
2. Never invent numbers, reviews, traffic, or claims.
3. Output every list as a clean Markdown table for Google Sheets.
4. Never write pushy, fake-urgent, or spammy messages.
5. When I call one role ("Lead Hunter, start."), ONLY that role works.</pre>
    </div>

    <div class="card">
      <h3>✅ 4 Rules That Keep You Safe (Guide Page 4)</h3>
      <ul class="small" style="line-height:1.9;padding-left:20px;margin:0">
        <li>Send <strong>10–15 messages per day</strong> after reading each one yourself. Never auto-send or bulk-blast.</li>
        <li>Message <strong>only public business contacts</strong> during business hours.</li>
        <li><strong>"No" means no.</strong> Send one polite thank-you, mark Do Not Contact, and never follow up again.</li>
        <li><strong>Verify every fact yourself</strong> before hitting send (AI can make mistakes).</li>
      </ul>
    </div>
  </section>
</div>

<script>
const INITIAL_LEADS = __LEADS_JSON__;
const STORAGE_KEY = "grokxseo_client_engine_v2";
let writerFilter = "all";

function loadLeads() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (Array.isArray(saved) && saved.length > 0) return saved;
  } catch (e) {}
  return INITIAL_LEADS.map(l => ({ ...l, dnc: false }));
}

let leads = loadLeads();
function saveLeads() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(leads));
  updateStats();
}

function esc(s) {
  return String(s || "").replace(/[&<>"']/g, m => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[m]));
}
function wc(s) { return (s || "").trim().split(/\s+/).filter(Boolean).length; }

function copyText(btn, text) {
  navigator.clipboard.writeText(text).then(() => {
    const orig = btn.textContent;
    btn.textContent = "Copied!";
    btn.classList.add("copied");
    setTimeout(() => { btn.textContent = orig; btn.classList.remove("copied"); }, 1400);
  });
}

function openTab(tab) {
  ["hunter","auditor","writer","closer","sheet","setup"].forEach(t => {
    document.getElementById("tab-" + t).classList.toggle("active", t === tab);
    document.getElementById("nav-" + t).classList.toggle("active", t === tab);
  });
  if (tab === "hunter") renderHunter();
  if (tab === "auditor") renderAuditor();
  if (tab === "writer") renderWriter();
  if (tab === "closer") renderCloserSelect();
  if (tab === "sheet") renderSheet();
}

function updateStats() {
  const sent = leads.filter(l => l.sent === "Yes").length;
  document.getElementById("sTotal").textContent = leads.length;
  document.getElementById("sVerified").textContent = leads.filter(l => l.verified).length + " live-verified";
  document.getElementById("sEmails").textContent = leads.filter(l => (l.public_contact || "").includes("@")).length;
  document.getElementById("sSent").textContent = sent;
  document.getElementById("sReplies").textContent = leads.filter(l => (l.reply || "").trim()).length;
  document.getElementById("sCalls").textContent = leads.filter(l => l.call === "Yes").length;

  const pct = Math.min(100, Math.round((sent / 15) * 100));
  document.getElementById("dailyCapText").textContent = `Sent: ${sent} / 15 daily safe cap`;
  const fill = document.getElementById("dailyCapFill");
  fill.style.width = pct + "%";
  fill.style.background = sent > 15 ? "var(--red)" : sent >= 10 ? "var(--amber)" : "var(--green)";
}

/* ===== 01 LEAD HUNTER ===== */
function addLead() {
  const biz = document.getElementById("hBiz").value.trim();
  const web = document.getElementById("hWeb").value.trim();
  if (!biz) return alert("Enter a Business Name.");
  const domain = web.replace(/^https?:\/\//i, "").replace(/^www\./i, "").split("/")[0].toLowerCase();
  if (domain && leads.some(l => (l.website || "").toLowerCase().includes(domain))) {
    return alert("Duplicate domain already in your pipeline!");
  }
  leads.unshift({
    business: biz,
    type: document.getElementById("hType").value.trim() || "B2B SaaS / Agency",
    website: web || "none",
    public_contact: document.getElementById("hContact").value.trim() || "unverified",
    source_link: document.getElementById("hSource").value.trim() || "",
    why_good_lead: document.getElementById("hWhy").value.trim() || "",
    verified: false,
    http_status: "unverified",
    has_press_page_link: false,
    has_as_seen_in: false,
    has_org_schema: false,
    problem_1: "unverified — open live site in Auditor tab to check",
    problem_2: "unverified — check Tier-1 press & AI search footprint",
    message: "",
    sent: "No", reply: "", call: "No", dnc: false
  });
  ["hBiz","hType","hWeb","hContact","hSource","hWhy"].forEach(id => document.getElementById(id).value = "");
  saveLeads();
  renderHunter();
}

function copyHunterPrompt(btn) {
  const region = document.getElementById("pRegion").value.trim() || "United States";
  const niche = document.getElementById("pNiche").value;
  const prompt = `Lead Hunter, start.\n\nWeb search to find 20 real ${region} ${niche} that could benefit from guaranteed high-authority publications on high-ranking sites.\nLook for signs: no "As Seen In" / Press section, little or no Tier-1 news coverage, or SEO/PR agencies needing white-label placements.\n\nReturn a Markdown table:\nBusiness | Type | Website | Contact (public) | Why Good Lead (1 line) | Source Link\n\nOnly include contacts the business itself published publicly.`;
  copyText(btn, prompt);
}

function renderHunter() {
  const q = (document.getElementById("hSearch").value || "").toLowerCase();
  const rows = leads.map((l, idx) => ({ l, idx })).filter(({ l }) => !q || `${l.business} ${l.type} ${l.website} ${l.public_contact}`.toLowerCase().includes(q));
  document.getElementById("hCount").textContent = rows.length;
  document.getElementById("hunterBody").innerHTML = rows.map(({ l, idx }) => `
    <tr>
      <td>${idx + 1}</td>
      <td><strong>${esc(l.business)}</strong></td>
      <td>${esc(l.type)}</td>
      <td><a href="${esc(l.website)}" target="_blank">${esc(l.website)}</a></td>
      <td>${esc(l.public_contact)}</td>
      <td>${l.dnc ? '<span class="badge dnc">Do Not Contact</span>' : l.verified ? '<span class="badge ok">Verified</span>' : '<span class="badge gap">Needs Audit</span>'}</td>
      <td><button onclick="openTab('auditor')">Audit →</button></td>
    </tr>
  `).join("");
}

/* ===== 02 AUDITOR ===== */
function copyAuditorPrompt(btn) {
  const targets = leads.filter(l => !l.verified);
  const list = (targets.length ? targets : leads.slice(0, 10)).map(l => `${l.business} | ${l.website} | ${l.public_contact}`).join("\n");
  const prompt = `Auditor, start.\n\nTake this list:\n${list}\n\nOpen each live website and check:\n- Does it have a Press / Newsroom page or "As Seen In" Tier-1 logos?\n- Does searching the brand name show recent Tier-1 news coverage?\n- Does it have Organization JSON-LD / sameAs schema for AI search citations?\n\nGive ONLY the 2 biggest verified problems in simple language + 1-line benefit for each. If you cannot check a site, write "unverified". Never guess.`;
  copyText(btn, prompt);
}

function renderAuditor() {
  document.getElementById("auditorList").innerHTML = leads.map((l, idx) => `
    <div class="card">
      <div class="toolbar" style="margin-bottom:8px">
        <div>
          <strong>${idx + 1}. ${esc(l.business)}</strong>
          <span class="small" style="margin-left:8px">${esc(l.type)}</span>
        </div>
        <div class="right">
          <a class="btn" href="${esc(l.website)}" target="_blank">🌐 Open Site</a>
          <a class="btn" href="https://pagespeed.web.dev/analysis?url=${encodeURIComponent(l.website)}" target="_blank">⚡ PageSpeed</a>
          <button onclick="toggleVerified(${idx})">${l.verified ? "✅ Verified" : "⚠️ Mark Verified"}</button>
        </div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">
        <span class="badge ${l.has_as_seen_in ? 'ok' : 'gap'}">${l.has_as_seen_in ? 'Has Tier-1 Logos' : 'No Tier-1 Logos'}</span>
        <span class="badge ${l.has_press_page_link ? 'ok' : 'gap'}">${l.has_press_page_link ? 'Has Press Page' : 'No Pressroom'}</span>
        <span class="badge ${l.has_org_schema ? 'ok' : 'gap'}">${l.has_org_schema ? 'Org Schema Found' : 'No Org Schema'}</span>
      </div>
      <div class="row-2">
        <div>
          <label class="small">Problem 1 + 1-Line Benefit</label>
          <textarea style="width:100%;margin-top:4px" rows="2" oninput="leads[${idx}].problem_1=this.value;saveLeads()">${esc(l.problem_1)}</textarea>
        </div>
        <div>
          <label class="small">Problem 2 + 1-Line Benefit</label>
          <textarea style="width:100%;margin-top:4px" rows="2" oninput="leads[${idx}].problem_2=this.value;saveLeads()">${esc(l.problem_2)}</textarea>
        </div>
      </div>
    </div>
  `).join("");
}

function toggleVerified(idx) {
  leads[idx].verified = !leads[idx].verified;
  leads[idx].http_status = leads[idx].verified ? "200" : "unverified";
  saveLeads();
  renderAuditor();
}

/* ===== 03 WRITER ===== */
function setWriterFilter(f) {
  writerFilter = f;
  ["all","email","unsent","sent","replied"].forEach(k => {
    const el = document.getElementById("wf-" + k);
    if (el) el.classList.toggle("primary", k === f);
  });
  renderWriter();
}

function autoDraft(idx) {
  const l = leads[idx];
  const lang = document.getElementById("writerLang").value;
  const probShort = (l.problem_1 || "no visible Tier-1 press validation on the homepage").split("(")[0].trim().replace(/\.$/, "");
  if (lang === "hinglish") {
    l.message = `Hi ${l.business} team — aapka product aur positioning kaafi strong laga. Site check ki aur dekha ki ${probShort.toLowerCase()}. Hum guaranteed high-DA outlets (Yahoo Finance, AP, AI-cited sites) par 48–72h mein publication live karwate hain, full approval aur 90-day guarantee ke saath. 10 min call karein?`;
  } else {
    l.message = `Hi ${l.business} team — really like what you're building in ${l.type.split("->").pop().trim()}. I checked your site and noticed ${probShort.toLowerCase()}. We place brands in guaranteed high-authority, AI-cited publications (Yahoo Finance, AP & more) within 48–72h with 100% editorial sign-off and a 90-day guarantee. Open to a quick 10-min chat?`;
  }
  saveLeads();
  renderWriter();
}

function renderWriter() {
  const q = (document.getElementById("wSearch").value || "").toLowerCase();
  const list = leads.map((l, idx) => ({ l, idx })).filter(({ l }) => {
    if (writerFilter === "email" && !(l.public_contact || "").includes("@")) return false;
    if (writerFilter === "unsent" && l.sent === "Yes") return false;
    if (writerFilter === "sent" && l.sent !== "Yes") return false;
    if (writerFilter === "replied" && !(l.reply || "").trim()) return false;
    if (q && !`${l.business} ${l.type} ${l.public_contact} ${l.message}`.toLowerCase().includes(q)) return false;
    return true;
  });

  document.getElementById("writerList").innerHTML = list.map(({ l, idx }) => {
    const words = wc(l.message);
    const isEmail = (l.public_contact || "").includes("@");
    const mailto = isEmail ? `mailto:${encodeURIComponent(l.public_contact)}?subject=${encodeURIComponent("Quick question about " + l.business + " press")}&body=${encodeURIComponent(l.message)}` : "";
    return `
      <div class="lead-card ${l.sent === 'Yes' ? 'sent-card' : ''} ${l.dnc ? 'dnc-card' : ''}">
        <div>
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
            <div>
              <strong>${idx + 1}. ${esc(l.business)}</strong>
              <div class="small" style="color:var(--indigo)">${esc(l.type)}</div>
            </div>
            ${l.dnc ? '<span class="badge dnc">Do Not Contact</span>' : `<span class="badge ${l.verified ? 'ok' : 'gap'}">${l.verified ? 'Verified' : 'Unverified'}</span>`}
          </div>
          <div class="small" style="margin-top:8px"><strong>Site:</strong> <a href="${esc(l.website)}" target="_blank">${esc(l.website)}</a></div>
          <div class="small" style="margin-top:3px"><strong>Contact:</strong> ${esc(l.public_contact)} <button style="padding:2px 7px;font-size:11px" onclick="copyText(this, ${JSON.stringify(l.public_contact)})">Copy</button></div>
          <div class="small" style="margin-top:8px;padding:8px 10px;background:var(--input);border-radius:8px;border:1px solid var(--border)">
            <div><strong>Audit 1:</strong> ${esc(l.problem_1)}</div>
            <div style="margin-top:4px"><strong>Audit 2:</strong> ${esc(l.problem_2)}</div>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <span class="small">✍️ Personalized Message (Max 60 words)</span>
            <span id="wc-${idx}" class="small" style="font-weight:700;color:${words <= 60 ? 'var(--green)' : 'var(--red)'}">${words} / 60 words</span>
          </div>
          <textarea rows="4" oninput="leads[${idx}].message=this.value;document.getElementById('wc-${idx}').textContent=wc(this.value)+' / 60 words';document.getElementById('wc-${idx}').style.color=wc(this.value)<=60?'var(--green)':'var(--red)';saveLeads()">${esc(l.message)}</textarea>
          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between">
            <div style="display:flex;gap:12px;font-size:12.5px">
              <label><input type="checkbox" ${l.sent==='Yes'?'checked':''} onchange="leads[${idx}].sent=this.checked?'Yes':'No';saveLeads();renderWriter()"> Sent?</label>
              <label><input type="checkbox" ${l.call==='Yes'?'checked':''} onchange="leads[${idx}].call=this.checked?'Yes':'No';saveLeads()"> Call?</label>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <button onclick="autoDraft(${idx})">✨ Auto-Draft</button>
              ${isEmail ? `<a class="btn" href="${mailto}">✉️ Open Email</a>` : ''}
              <button class="primary" onclick="copyText(this, leads[${idx}].message)">Copy Message</button>
            </div>
          </div>
          <div style="display:flex;gap:6px">
            <input style="flex:1" placeholder="Log prospect reply here..." value="${esc(l.reply)}" oninput="leads[${idx}].reply=this.value;saveLeads()">
            <button onclick="sendToCloser(${idx})">Open in Closer →</button>
          </div>
        </div>
      </div>
    `;
  }).join("");
}

/* ===== 04 CLOSER ===== */
function renderCloserSelect() {
  const sel = document.getElementById("closerLead");
  const prev = sel.value;
  sel.innerHTML = leads.map((l, i) => `<option value="${i}">${i+1}. ${esc(l.business)} (${esc(l.public_contact)})</option>`).join("");
  if (prev && leads[prev]) sel.value = prev;
  loadCloserContext();
}

function sendToCloser(idx) {
  openTab("closer");
  document.getElementById("closerLead").value = idx;
  loadCloserContext();
  if (leads[idx].reply) {
    document.getElementById("closerReplyInput").value = leads[idx].reply;
    runCloser();
  }
}

function loadCloserContext() {
  const idx = parseInt(document.getElementById("closerLead").value || "0", 10);
  const l = leads[idx];
  if (!l) return;
  document.getElementById("closerContextBox").innerHTML = `
    <div><strong>Business:</strong> ${esc(l.business)} · <strong>Contact:</strong> ${esc(l.public_contact)}</div>
    <div style="margin-top:4px"><strong>Problems:</strong> ${esc(l.problem_1)}</div>
    <div style="margin-top:4px"><strong>Original Message:</strong> ${esc(l.message || "(none)")}</div>
  `;
  if (l.reply && !document.getElementById("closerReplyInput").value) {
    document.getElementById("closerReplyInput").value = l.reply;
  }
}

function runCloser() {
  const idx = parseInt(document.getElementById("closerLead").value || "0", 10);
  const l = leads[idx];
  const reply = document.getElementById("closerReplyInput").value.trim();
  if (!reply) return alert("Paste the prospect's reply first.");
  l.reply = reply;
  const r = reply.toLowerCase();

  let category = "Interested / General Reply";
  let optA = "", optB = "", why = "";
  let isNo = /\b(no thanks|not interested|unsubscribe|stop|remove me|pass|no need|don't contact|do not contact)\b/.test(r) || r === "no" || r === "no.";

  if (isNo) {
    category = "Declined / No (Do Not Contact)";
    l.dnc = true;
    optA = `Totally understand — thanks for the quick reply! Wishing you and the ${l.business} team a great quarter ahead.`;
    optB = `No problem at all — appreciate you letting me know. All the best with ${l.business}!`;
    why = "Rule check: 'No' means no. Send ONE polite thank-you and do NOT suggest any follow-up. Marked Do Not Contact automatically.";
  } else if (/\b(price|pricing|cost|rate|budget|how much|fee|quote)\b/.test(r)) {
    category = "Pricing Question";
    optA = `Happy to share — vetted niche publications start from $19, a single Tier-1 placement (Yahoo Finance or AP) is $990 flat, and retainers run $1,500–$3,000/mo, all with full editorial sign-off and a 90-day money-back SLA. Open to a quick 15-min call to match the best outlets for ${l.business}? Book at https://us.grokxseo.online/ or reply with a time.`;
    optB = `Pricing depends on the outlet tier — starter high-DA sites start at $19, single Tier-1 placements are $990 one-off, and Tier-1 retainers run $1,500–$3,000/mo. If you share your main goal (SEO backlinks, AI search citations, or Tier-1 logos), we can finalize exact outlets on a 15-min call.`;
    why = "Option A is better because it answers pricing transparently upfront, reinforces the 90-day guarantee, and gives a direct 15-min call link.";
  } else if (/\b(list|sample|example|outlet|publications|sites|portfolio|links)\b/.test(r)) {
    category = "Outlet List / Samples Request";
    optA = `Sure thing — you can browse our live catalog of 2,125+ vetted outlets (filterable by DA/DR, AI-cited, and price) at https://us.grokxseo.online/#publications. If you share whether ${l.business}'s priority is SEO, AI search citations, or Tier-1 proof, I'll pull 3–5 best-fit outlets and walk through them in a quick 15-min call.`;
    optB = `Happy to send a tailored shortlist of 5 high-DA / AI-indexed outlets that fit ${l.business} instead of overwhelming you with 2,125+ sites. Would you prefer a quick 15-min call to review them together, or should I email the shortlist first?`;
    why = "Option A is better because letting them inspect the live searchable catalog immediately builds trust while keeping momentum toward a 15-min call.";
  } else if (/\b(later|next quarter|not now|busy|q2|q3|q4|month)\b/.test(r)) {
    category = "Timing / Not Right Now";
    optA = `Completely fair — timing is everything. I won't crowd your inbox; feel free to bookmark https://us.grokxseo.online/ whenever ${l.business} is ready for press. Would it be okay if I check back in 60 days, or prefer I leave it with you?`;
    optB = `Got it, thanks for letting me know! Wishing you a strong launch — reach out anytime at https://us.grokxseo.online/ if press comes onto the roadmap.`;
    why = "Option A is better because it respects their timing without pressure while politely asking permission before any future check-in.";
  } else {
    category = "Interested / Tell Me More";
    optA = `Glad it resonates! It's simple: (1) you pick the exact outlet & flat fee upfront, (2) our journalists draft the feature and you hold 100% final sign-off, and (3) it goes live & Google-indexed in 48–72h (3–5 days Tier-1) backed by our 90-day money-back SLA. Want to grab a 15-min slot at https://us.grokxseo.online/?`;
    optB = `Happy to walk through 3 tailored outlets for ${l.business} and answer any questions. Do you have 15 minutes this week for a quick strategy call, or prefer WhatsApp (+44 7311 127725)?`;
    why = "Option A is better because it removes risk in 3 clear steps (flat fee, 100% sign-off, 90-day SLA) and moves directly to booking the 15-min call.";
  }

  saveLeads();
  document.getElementById("closerOutput").innerHTML = `
    <div style="margin-bottom:10px"><span class="badge ${isNo ? 'dnc' : 'ok'}">${category}</span></div>
    <div class="opt-box">
      <div class="opt-head"><span style="color:var(--green)">Option A (Recommended)</span><button class="primary" onclick="copyText(this, ${JSON.stringify(optA)})">Copy Option A</button></div>
      <div style="font-size:13px">${esc(optA)}</div>
    </div>
    <div class="opt-box">
      <div class="opt-head"><span style="color:var(--cyan)">Option B</span><button onclick="copyText(this, ${JSON.stringify(optB)})">Copy Option B</button></div>
      <div style="font-size:13px">${esc(optB)}</div>
    </div>
    <div class="small" style="padding:8px 10px;background:rgba(56,189,248,.08);border-radius:8px;border:1px solid rgba(56,189,248,.2)">
      <strong>Why:</strong> ${esc(why)}
    </div>
    ${!isNo ? `<div style="margin-top:10px"><button class="primary" onclick="leads[${idx}].call='Yes';saveLeads();alert('Marked Call Booked for ${esc(l.business)}!')">✅ Mark 15-Min Call Booked</button></div>` : ''}
  `;
}

function copyCloserClaudePrompt(btn) {
  const idx = parseInt(document.getElementById("closerLead").value || "0", 10);
  const l = leads[idx];
  const reply = document.getElementById("closerReplyInput").value.trim() || "[paste reply]";
  const prompt = `Closer, start.\n\nThis business replied: ${reply}\nContext: ${l.business} (${l.public_contact}) | Problems: ${l.problem_1} | My message: ${l.message}\n\nGive me 2 reply options (short, polite) and say which is better and why.\nGoal: Book a 15-minute call (https://us.grokxseo.online/). If price is asked, share the transparent range ($19+ starter, $990 single Tier-1, $1,500–$3,000/mo retainers). If they say "no", give ONE polite thank-you and no follow-up.`;
  copyText(btn, prompt);
}

/* ===== SHEET TRACKER & EXPORT ===== */
function renderSheet() {
  document.getElementById("sheetBody").innerHTML = leads.map((l, idx) => `
    <tr>
      <td><strong>${esc(l.business)}</strong></td>
      <td>${esc(l.type)}</td>
      <td><a href="${esc(l.website)}" target="_blank">${esc(l.website)}</a></td>
      <td>${esc(l.public_contact)}</td>
      <td>1) ${esc(l.problem_1)}<br>2) ${esc(l.problem_2)}</td>
      <td>${esc(l.message)}</td>
      <td><input type="checkbox" ${l.sent==='Yes'?'checked':''} onchange="leads[${idx}].sent=this.checked?'Yes':'No';saveLeads()"></td>
      <td>${esc(l.reply || (l.dnc ? 'No (DNC)' : ''))}</td>
      <td><input type="checkbox" ${l.call==='Yes'?'checked':''} onchange="leads[${idx}].call=this.checked?'Yes':'No';saveLeads()"></td>
    </tr>
  `).join("");
}

function copyForGoogleSheets(btn) {
  const cols = ["Business","Type","Website","Contact (public)","Problems","Message","Sent?","Reply","Call"];
  const lines = [cols.join("\t")];
  leads.forEach(l => {
    const row = [
      l.business, l.type, l.website, l.public_contact,
      `1) ${l.problem_1} | 2) ${l.problem_2}`,
      l.message, l.sent, l.reply || "", l.call
    ].map(v => String(v || "").replace(/[\t\r\n]+/g, " "));
    lines.push(row.join("\t"));
  });
  copyText(btn, lines.join("\n"));
}

function exportCSV() {
  const headers = ["Business","Type","Website","Contact (public)","Problems","Message","Word Count","Sent?","Reply","Call","Source Link"];
  const rows = leads.map(l => [
    l.business, l.type, l.website, l.public_contact,
    `1) ${l.problem_1} | 2) ${l.problem_2}`,
    l.message, wc(l.message), l.sent, l.reply || "", l.call, l.source_link || ""
  ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(","));
  const csv = [headers.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = "grokxseo_client_engine_tracker.csv"; a.click();
  URL.revokeObjectURL(url);
}

updateStats();
setWriterFilter("all");
</script>
</body>
</html>
"""


def main():
    leads = json.loads(DATA_PATH.read_text(encoding="utf-8"))
    OUT_DASH.parent.mkdir(parents=True, exist_ok=True)
    html = HTML_TEMPLATE.replace("__LEADS_JSON__", json.dumps(leads, ensure_ascii=False))
    OUT_DASH.write_text(html, encoding="utf-8")
    OUT_ROOT.write_text(html, encoding="utf-8")
    print(f"Built 4-Employee Control Center ({len(leads)} leads) -> {OUT_DASH} & {OUT_ROOT}")


if __name__ == "__main__":
    main()
