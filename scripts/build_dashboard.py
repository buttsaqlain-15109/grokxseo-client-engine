#!/usr/bin/env python3
"""
Generates a self-contained, zero-dependency interactive HTML dashboard
at dashboard/index.html from data/batch1_final_20.json.
Works directly via file:// with no server or CORS issues.
"""

import json
from pathlib import Path

BASE = Path("/Users/muhammadsaqlain/Desktop/GrokxSEO employee ")
DATA_PATH = BASE / "data" / "batch1_final_20.json"
OUT_PATH = BASE / "dashboard" / "index.html"

HTML_TEMPLATE = r"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>GrokXSeo Client Engine — 4 AI Employees Control Center</title>
<style>
  :root {
    --bg: #0b0d17;
    --card: #121629;
    --card-2: #171c34;
    --border: #252c4a;
    --text: #eef1ff;
    --muted: #9aa3c7;
    --cyan: #38bdf8;
    --purple: #a78bfa;
    --pink: #f472b6;
    --amber: #fbbf24;
    --green: #34d399;
    --red: #f87171;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif;
    background: radial-gradient(circle at top right, #1b1640 0%, var(--bg) 45%);
    color: var(--text); line-height: 1.5; min-height: 100vh;
  }
  .wrap { max-width: 1280px; margin: 0 auto; padding: 28px 20px 64px; }
  header {
    display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end;
    gap: 16px; border-bottom: 1px solid var(--border); padding-bottom: 20px; margin-bottom: 24px;
  }
  .eyebrow { color: var(--cyan); font-size: 12px; letter-spacing: 0.14em; text-transform: uppercase; font-weight: 700; }
  h1 { margin: 6px 0 4px; font-size: 28px; letter-spacing: -0.02em; }
  .sub { color: var(--muted); font-size: 14px; margin: 0; }
  .sub a { color: var(--cyan); text-decoration: none; }
  .actions { display: flex; gap: 10px; flex-wrap: wrap; }
  button {
    background: var(--card-2); color: var(--text); border: 1px solid var(--border);
    padding: 9px 14px; border-radius: 9px; font-size: 13px; font-weight: 600; cursor: pointer;
    transition: all 0.15s ease;
  }
  button:hover { border-color: var(--cyan); transform: translateY(-1px); }
  button.primary { background: linear-gradient(135deg, #0ea5e9, #6366f1); border: none; color: #fff; }
  button.copied { background: #065f46; border-color: var(--green); color: #ecfdf5; }

  .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px; margin-bottom: 22px; }
  .stat {
    background: var(--card); border: 1px solid var(--border); border-radius: 12px; padding: 14px 16px;
  }
  .stat-label { font-size: 12px; color: var(--muted); text-transform: uppercase; letter-spacing: 0.06em; }
  .stat-val { font-size: 26px; font-weight: 700; margin-top: 4px; }
  .stat-note { font-size: 12px; color: var(--muted); margin-top: 2px; }

  .tabs { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 18px; align-items: center; }
  .tab { background: transparent; border: 1px solid var(--border); color: var(--muted); }
  .tab.active { background: var(--card-2); color: var(--text); border-color: var(--cyan); }
  .search {
    margin-left: auto; background: var(--card); border: 1px solid var(--border); color: var(--text);
    padding: 8px 12px; border-radius: 8px; font-size: 13px; min-width: 220px;
  }

  .grid { display: grid; grid-template-columns: 1fr; gap: 14px; }
  .lead {
    background: var(--card); border: 1px solid var(--border); border-radius: 14px; padding: 18px;
    display: grid; grid-template-columns: 1.1fr 1.3fr; gap: 18px;
  }
  @media (max-width: 900px) { .lead { grid-template-columns: 1fr; } }
  .lead.sent-row { border-color: rgba(52, 211, 153, 0.35); }
  .lead-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; }
  .lead-name { font-size: 18px; font-weight: 700; margin: 0; }
  .lead-type { font-size: 12px; color: var(--purple); margin-top: 2px; }
  .badges { display: flex; gap: 6px; flex-wrap: wrap; margin: 10px 0; }
  .badge {
    font-size: 11px; padding: 3px 8px; border-radius: 999px; font-weight: 600;
    background: var(--card-2); border: 1px solid var(--border); color: var(--muted);
  }
  .badge.ok { color: var(--green); border-color: rgba(52,211,153,.35); }
  .badge.gap { color: var(--amber); border-color: rgba(251,191,36,.35); }
  .badge.email { color: var(--cyan); border-color: rgba(56,189,248,.35); }
  .meta-line { font-size: 13px; color: var(--muted); margin: 4px 0; word-break: break-word; }
  .meta-line a { color: var(--cyan); text-decoration: none; }
  .problems {
    margin-top: 10px; padding: 10px 12px; border-radius: 10px; background: rgba(255,255,255,0.025);
    border: 1px solid var(--border); font-size: 12.5px; color: #d6dcf5;
  }
  .problems div + div { margin-top: 6px; padding-top: 6px; border-top: 1px dashed var(--border); }

  .msg-box { display: flex; flex-direction: column; gap: 10px; }
  .msg-head { display: flex; justify-content: space-between; align-items: center; font-size: 12px; color: var(--muted); }
  textarea.msg {
    width: 100%; min-height: 112px; resize: vertical; background: #0d1020; color: var(--text);
    border: 1px solid var(--border); border-radius: 10px; padding: 11px 12px; font-size: 13.5px;
    font-family: inherit; line-height: 1.5;
  }
  textarea.msg:focus { outline: none; border-color: var(--cyan); }
  .controls { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; justify-content: space-between; }
  .checks { display: flex; gap: 14px; align-items: center; font-size: 13px; }
  .checks label { display: flex; align-items: center; gap: 6px; cursor: pointer; }
  .reply-input {
    width: 100%; background: #0d1020; border: 1px solid var(--border); color: var(--text);
    padding: 7px 10px; border-radius: 8px; font-size: 12.5px;
  }

  .panel { display: none; }
  .panel.active { display: block; }
  .playbook-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 16px; }
  .pb-card { background: var(--card); border: 1px solid var(--border); border-radius: 14px; padding: 18px; }
  .pb-card h3 { margin: 0 0 10px; font-size: 16px; color: var(--cyan); }
  .pb-opt { background: #0d1020; border: 1px solid var(--border); border-radius: 10px; padding: 12px; margin-bottom: 10px; font-size: 13px; }
  .pb-opt-title { font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: var(--green); font-weight: 700; margin-bottom: 6px; display: flex; justify-content: space-between; align-items: center; }
  .safety-bar {
    background: rgba(56, 189, 248, 0.08); border: 1px solid rgba(56, 189, 248, 0.25);
    border-radius: 10px; padding: 10px 14px; font-size: 13px; color: #dbeafe; margin-bottom: 18px;
  }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div>
      <div class="eyebrow">GrokXSeo · Client Engine · Batch 1 (US B2B SaaS &amp; AI Startups)</div>
      <h1>4 AI Employees Control Center</h1>
      <p class="sub">High-Authority Publications &amp; Digital PR for <a href="https://us.grokxseo.online/" target="_blank">us.grokxseo.online</a> · 20 Live-Verified Leads</p>
    </div>
    <div class="actions">
      <button onclick="switchView('leads')" id="btnLeads" class="primary">📋 Leads &amp; Outreach (20)</button>
      <button onclick="switchView('closer')" id="btnCloser">🤝 Closer Playbook</button>
      <button onclick="exportCSV()">⬇️ Export CSV (Google Sheets)</button>
    </div>
  </header>

  <div class="safety-bar">
    <strong>Daily Safety Rules (from Guide):</strong> Send <strong>10–15 messages/day</strong> manually after reading each one. Never auto-send or bulk-blast. Only message public business contacts during working hours. If someone says "No", send one polite thank-you and stop.
  </div>

  <div class="stats">
    <div class="stat"><div class="stat-label">Total Verified Leads</div><div class="stat-val" id="sTotal">20</div><div class="stat-note">100% live HTTP 200 audited</div></div>
    <div class="stat"><div class="stat-label">Direct Emails Found</div><div class="stat-val" id="sEmails">0</div><div class="stat-note">Public site emails</div></div>
    <div class="stat"><div class="stat-label">Sent</div><div class="stat-val" id="sSent">0</div><div class="stat-note">Target: 10–15/day</div></div>
    <div class="stat"><div class="stat-label">Replies Logged</div><div class="stat-val" id="sReplies">0</div><div class="stat-note">Use Closer tab on reply</div></div>
    <div class="stat"><div class="stat-label">Calls Booked</div><div class="stat-val" id="sCalls">0</div><div class="stat-note">Goal: 15-min strategy call</div></div>
  </div>

  <div id="viewLeads" class="panel active">
    <div class="tabs">
      <button class="tab active" onclick="setFilter('all', this)">All (20)</button>
      <button class="tab" onclick="setFilter('email', this)">Direct Email</button>
      <button class="tab" onclick="setFilter('unsent', this)">Not Sent</button>
      <button class="tab" onclick="setFilter('sent', this)">Sent</button>
      <button class="tab" onclick="setFilter('replied', this)">Replied</button>
      <input type="text" class="search" id="searchBox" placeholder="Search business, niche, contact..." oninput="renderLeads()">
    </div>
    <div class="grid" id="leadGrid"></div>
  </div>

  <div id="viewCloser" class="panel">
    <div class="playbook-grid">
      <div class="pb-card">
        <h3>1. "How much does it cost?"</h3>
        <div class="pb-opt">
          <div class="pb-opt-title"><span>Option A · Direct &amp; Transparent (Recommended)</span><button onclick="copyText(this, 'Happy to share — vetted niche publications start from $19, a single Tier-1 placement (like Yahoo Finance or AP) is $990 one-off, and ongoing retainers run $1,500–$3,000/mo, all backed by a 90-day money-back guarantee. Want to hop on a quick 15-min call so I can match the best outlets to your budget and goals? You can pick a slot at https://us.grokxseo.online/ or reply with a time that works.')">Copy</button></div>
          Happy to share — vetted niche publications start from $19, a single Tier-1 placement (like Yahoo Finance or AP) is $990 one-off, and ongoing retainers run $1,500–$3,000/mo, all backed by a 90-day money-back guarantee. Want to hop on a quick 15-min call so I can match the best outlets to your budget and goals? You can pick a slot at https://us.grokxseo.online/ or reply with a time that works.
        </div>
        <div class="pb-opt">
          <div class="pb-opt-title"><span>Option B · Consultative</span><button onclick="copyText(this, 'Pricing depends on the outlet tier — starter high-DA sites start at $19, single Tier-1 features (Yahoo Finance / AP) are $990 flat, and Tier-1 retainers (Forbes/Bloomberg/Business Insider) run $1,500–$3,000/mo with full editorial sign-off. If you share your main goal (SEO backlinks, AI search citations, or Tier-1 logos), we can narrow down exact outlets in a quick 15-min chat.')">Copy</button></div>
          Pricing depends on the outlet tier — starter high-DA sites start at $19, single Tier-1 features (Yahoo Finance / AP) are $990 flat, and Tier-1 retainers (Forbes/Bloomberg/Business Insider) run $1,500–$3,000/mo with full editorial sign-off. If you share your main goal (SEO backlinks, AI search citations, or Tier-1 logos), we can narrow down exact outlets in a quick 15-min chat.
        </div>
      </div>

      <div class="pb-card">
        <h3>2. "Send me your publication list / examples"</h3>
        <div class="pb-opt">
          <div class="pb-opt-title"><span>Option A · Live Catalog + Soft CTA (Recommended)</span><button onclick="copyText(this, 'Sure thing — you can browse our live catalog of 2,125+ vetted outlets (filterable by DA/DR, AI-cited, and price) right here: https://us.grokxseo.online/#publications. If you tell me whether your priority is SEO rankings, AI search citations, or Tier-1 brand proof, I can also pull 3–5 best-fit outlets and walk you through them in a quick 10–15 min call.')">Copy</button></div>
          Sure thing — you can browse our live catalog of 2,125+ vetted outlets (filterable by DA/DR, AI-cited, and price) right here: https://us.grokxseo.online/#publications. If you tell me whether your priority is SEO rankings, AI search citations, or Tier-1 brand proof, I can also pull 3–5 best-fit outlets and walk you through them in a quick 10–15 min call.
        </div>
        <div class="pb-opt">
          <div class="pb-opt-title"><span>Option B · Curated Shortlist</span><button onclick="copyText(this, 'Absolutely! Rather than overwhelming you with 2,125+ outlets, I can send a tailored shortlist of 5 high-DA / AI-indexed publications that fit your exact niche. Would you prefer a quick 15-min call to review them together, or should I email the shortlist first?')">Copy</button></div>
          Absolutely! Rather than overwhelming you with 2,125+ outlets, I can send a tailored shortlist of 5 high-DA / AI-indexed publications that fit your exact niche. Would you prefer a quick 15-min call to review them together, or should I email the shortlist first?
        </div>
      </div>

      <div class="pb-card">
        <h3>3. "Sounds interesting, tell me more"</h3>
        <div class="pb-opt">
          <div class="pb-opt-title"><span>Option A · 3-Step Summary + Booking (Recommended)</span><button onclick="copyText(this, 'Glad it resonates! It is simple: (1) you pick the exact outlet(s) and flat fee upfront, (2) our journalists draft the article and you get 100% final sign-off, and (3) it goes live & Google-indexed in 48–72h (3–5 days for Tier-1) backed by our 90-day money-back guarantee. Want to grab a 15-min slot at https://us.grokxseo.online/ to map out the best outlets for your brand?')">Copy</button></div>
          Glad it resonates! It is simple: (1) you pick the exact outlet(s) and flat fee upfront, (2) our journalists draft the article and you get 100% final sign-off, and (3) it goes live &amp; Google-indexed in 48–72h (3–5 days for Tier-1) backed by our 90-day money-back guarantee. Want to grab a 15-min slot at https://us.grokxseo.online/ to map out the best outlets for your brand?
        </div>
      </div>

      <div class="pb-card">
        <h3>4. "Not right now" / "No thanks"</h3>
        <div class="pb-opt">
          <div class="pb-opt-title"><span>Polite Close (No Follow-Up!)</span><button onclick="copyText(this, 'Totally understand — thanks for the quick reply! Wishing you and the team a great quarter ahead.')">Copy</button></div>
          Totally understand — thanks for the quick reply! Wishing you and the team a great quarter ahead.
        </div>
      </div>
    </div>
  </div>
</div>

<script>
const INITIAL_LEADS = __LEADS_JSON__;
const STORAGE_KEY = "grokxseo_client_engine_batch1_v1";
let currentFilter = "all";

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (Array.isArray(saved) && saved.length === INITIAL_LEADS.length) return saved;
  } catch (e) {}
  return INITIAL_LEADS.map(l => ({ ...l }));
}

let leads = loadState();
function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(leads));
  updateStats();
}

function updateStats() {
  document.getElementById("sTotal").textContent = leads.length;
  document.getElementById("sEmails").textContent = leads.filter(l => l.public_contact.includes("@")).length;
  document.getElementById("sSent").textContent = leads.filter(l => l.sent === "Yes").length;
  document.getElementById("sReplies").textContent = leads.filter(l => (l.reply || "").trim().length > 0).length;
  document.getElementById("sCalls").textContent = leads.filter(l => l.call === "Yes").length;
}

function switchView(view) {
  document.getElementById("viewLeads").classList.toggle("active", view === "leads");
  document.getElementById("viewCloser").classList.toggle("active", view === "closer");
  document.getElementById("btnLeads").classList.toggle("primary", view === "leads");
  document.getElementById("btnCloser").classList.toggle("primary", view === "closer");
}

function setFilter(f, btn) {
  currentFilter = f;
  document.querySelectorAll(".tab").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
  renderLeads();
}

function esc(s) {
  return String(s || "").replace(/[&<>"']/g, m => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[m]));
}

function wordCount(s) {
  return (s || "").trim().split(/\s+/).filter(Boolean).length;
}

function copyText(btn, text) {
  navigator.clipboard.writeText(text).then(() => {
    const orig = btn.textContent;
    btn.textContent = "Copied!";
    btn.classList.add("copied");
    setTimeout(() => { btn.textContent = orig; btn.classList.remove("copied"); }, 1400);
  });
}

function renderLeads() {
  const q = (document.getElementById("searchBox").value || "").toLowerCase();
  const grid = document.getElementById("leadGrid");
  const filtered = leads.map((l, idx) => ({ l, idx })).filter(({ l }) => {
    if (currentFilter === "email" && !l.public_contact.includes("@")) return false;
    if (currentFilter === "unsent" && l.sent === "Yes") return false;
    if (currentFilter === "sent" && l.sent !== "Yes") return false;
    if (currentFilter === "replied" && !(l.reply || "").trim()) return false;
    if (q) {
      const hay = `${l.business} ${l.type} ${l.website} ${l.public_contact} ${l.message}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  grid.innerHTML = filtered.map(({ l, idx }) => {
    const wc = wordCount(l.message);
    const isEmail = l.public_contact.includes("@");
    return `
      <div class="lead ${l.sent === "Yes" ? "sent-row" : ""}">
        <div>
          <div class="lead-head">
            <div>
              <h2 class="lead-name">${idx + 1}. ${esc(l.business)}</h2>
              <div class="lead-type">${esc(l.type)}</div>
            </div>
            <span class="badge ok">HTTP ${esc(l.http_status)} Verified</span>
          </div>
          <div class="badges">
            <span class="badge ${isEmail ? "email" : ""}">${isEmail ? "Direct Email" : "Contact Page"}</span>
            <span class="badge ${l.has_as_seen_in ? "ok" : "gap"}">${l.has_as_seen_in ? "Has Press Logos" : "No Tier-1 Logos"}</span>
            <span class="badge ${l.has_press_page_link ? "ok" : "gap"}">${l.has_press_page_link ? "Has Press Link" : "No Pressroom"}</span>
            <span class="badge ${l.has_org_schema ? "ok" : "gap"}">${l.has_org_schema ? "Org Schema" : "No Org Schema"}</span>
          </div>
          <div class="meta-line"><strong>Website:</strong> <a href="${esc(l.website)}" target="_blank">${esc(l.website)}</a></div>
          <div class="meta-line"><strong>Contact:</strong> ${isEmail ? `<a href="mailto:${esc(l.public_contact)}">${esc(l.public_contact)}</a>` : `<a href="${esc(l.website)}" target="_blank">${esc(l.public_contact)}</a>`} <button style="padding:2px 8px;font-size:11px;margin-left:6px" onclick="copyText(this, ${JSON.stringify(l.public_contact)})">Copy</button></div>
          <div class="meta-line"><strong>Source:</strong> <a href="${esc(l.source_link)}" target="_blank">YC Directory Profile</a></div>
          <div class="problems">
            <div><strong>Problem 1:</strong> ${esc(l.problem_1)}</div>
            <div><strong>Problem 2:</strong> ${esc(l.problem_2)}</div>
          </div>
        </div>
        <div class="msg-box">
          <div class="msg-head">
            <span>✍️ Personalized Outreach Message</span>
            <span id="wc-${idx}" style="color:${wc <= 60 ? 'var(--green)' : 'var(--red)'}">${wc} / 60 words</span>
          </div>
          <textarea class="msg" oninput="updateMsg(${idx}, this.value)">${esc(l.message)}</textarea>
          <div class="controls">
            <div class="checks">
              <label><input type="checkbox" ${l.sent === "Yes" ? "checked" : ""} onchange="toggleField(${idx}, 'sent', this.checked)"> Sent?</label>
              <label><input type="checkbox" ${l.call === "Yes" ? "checked" : ""} onchange="toggleField(${idx}, 'call', this.checked)"> Call Booked?</label>
            </div>
            <button class="primary" onclick="copyText(this, leads[${idx}].message)">Copy Message</button>
          </div>
          <input class="reply-input" placeholder="Paste prospect reply here (then open Closer Playbook)..." value="${esc(l.reply)}" oninput="updateReply(${idx}, this.value)">
        </div>
      </div>
    `;
  }).join("");
}

function updateMsg(idx, val) {
  leads[idx].message = val;
  const wc = wordCount(val);
  const el = document.getElementById(`wc-${idx}`);
  if (el) {
    el.textContent = `${wc} / 60 words`;
    el.style.color = wc <= 60 ? "var(--green)" : "var(--red)";
  }
  saveState();
}

function toggleField(idx, field, checked) {
  leads[idx][field] = checked ? "Yes" : "No";
  saveState();
  renderLeads();
}

function updateReply(idx, val) {
  leads[idx].reply = val;
  saveState();
}

function exportCSV() {
  const headers = ["Business","Type","Website","Contact (public)","Problems","Message","Word Count","Sent?","Reply","Call","Source Link"];
  const rows = leads.map(l => [
    l.business, l.type, l.website, l.public_contact,
    `1) ${l.problem_1} | 2) ${l.problem_2}`,
    l.message, wordCount(l.message), l.sent, l.reply || "", l.call, l.source_link
  ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(","));
  const csv = [headers.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = "grokxseo_client_engine_tracker.csv"; a.click();
  URL.revokeObjectURL(url);
}

updateStats();
renderLeads();
</script>
</body>
</html>
"""


def main():
    leads = json.loads(DATA_PATH.read_text(encoding="utf-8"))
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    html = HTML_TEMPLATE.replace("__LEADS_JSON__", json.dumps(leads, ensure_ascii=False))
    OUT_PATH.write_text(html, encoding="utf-8")
    print(f"Generated interactive dashboard at {OUT_PATH}")


if __name__ == "__main__":
    main()
