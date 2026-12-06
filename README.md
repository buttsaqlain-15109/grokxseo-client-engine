# GrokXSeo Client Engine — 4 AI Employees System

Built and executed for **[https://us.grokxseo.online/](https://us.grokxseo.online/)** (High-Authority Publications, Tier-1 Media Placements, High-DA Backlinks & AI/LLM Search Citations), following every rule in the *Client Engine* guide.

---

## What's Inside This Workspace

| File / Folder | Purpose |
| :--- | :--- |
| `prompts/00_PROJECT_INSTRUCTIONS.md` | Master Claude Project instructions pre-filled for `us.grokxseo.online` |
| `prompts/01_LEAD_HUNTER.md` | Role 01 prompt — hunts 20 high-fit businesses in 1 niche per batch |
| `prompts/02_AUDITOR.md` | Role 02 prompt — audits Press/Newsroom, Tier-1 proof, & AI/LLM entity signals |
| `prompts/03_WRITER.md` | Role 03 prompt — writes unique `<60-word` non-spammy outreach messages |
| `prompts/04_CLOSER.md` | Role 04 prompt — turns replies into 15-min strategy calls |
| `playbooks/04_CLOSER_PLAYBOOK.md` | Ready-to-send Closer reply options (Pricing, Publication List, Interested, No) |
| `scripts/audit_leads.py` | Zero-dependency Python auditor that live-checks websites (no guessing!) |
| `tracker/client_engine_tracker.csv` | **Google Sheets-ready CSV** with all 20 live-verified Batch 1 leads |
| `dashboard/index.html` | Interactive local **Control Center** to copy messages, track sends/replies/calls & export CSV |

---

## Quick Start (Daily 30-Minute Workflow)

1. **Open the Control Center:** Double-click `dashboard/index.html` in Finder (or open it in Chrome/Safari).
2. **Import into Google Sheets (Optional):** Open Google Sheets → **File → Import → Upload** → select `tracker/client_engine_tracker.csv`.
3. **Send 10–15 Messages/Day (Manually):**
   - Start with the **11 leads with direct public emails** (filter by **Direct Email** in the dashboard).
   - Read each message, add your sender name/signature, and send manually during US business hours.
   - Check `Sent?` in the dashboard (saves automatically in your browser).
4. **Handle Replies with Closer:**
   - When a prospect replies, paste it into the dashboard's reply box and use `playbooks/04_CLOSER_PLAYBOOK.md` (or paste into your Claude Project using `prompts/04_CLOSER.md`).
   - Goal: book a **15-minute strategy call** via `https://us.grokxseo.online/` or WhatsApp `+44 7311 127725`.
5. **Run Batch 2 Anytime:**
   - Create a Claude Project named `GrokXSeo Client Engine`, paste `prompts/00_PROJECT_INSTRUCTIONS.md`, and run Roles 01 → 02 → 03 on a new niche (e.g., *Boutique US SEO Agencies for White-Label Reselling*, *US Immigration Law Firms for O-1/EB-1A Media Evidence*, or *Series A FinTech Startups*).
   - You can also audit any new JSON lead list live with:
     ```bash
     python3 scripts/audit_leads.py data/your_leads.json data/your_leads_audited.json
     ```
