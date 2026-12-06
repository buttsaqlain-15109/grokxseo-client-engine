# GrokxSEO AI Client Acquisition & Sales Operating System — Setup, Secrets & Recovery Guide

## 1. Architecture Overview
- **Frontend:** 14-section Master CRM Dashboard (`dashboard/index.html`, `dashboard/app.js`, `dashboard/styles.css`) hosted on **Cloudflare Pages**.
- **Backend:** Cloudflare Pages Functions (`functions/api/[[path]].js`, `functions/_lib/utils.js`, `functions/_lib/engines.js`).
- **Database:** **Cloudflare D1** (`grokxseo-client-engine-db`, ID `845761bc-d5e2-4e29-94d1-681bb17a45fb`, binding `DB`), managed via SQL migrations in `migrations/`.
- **Authentication & Security:** PBKDF2-SHA256 salted password hashing (100,000 iterations), revocable server-side sessions (`sessions` table), `HttpOnly; Secure; SameSite=Lax` cookies, role-based access (`owner`, `operator`, `viewer`), parameterized SQL queries, permanent Do-Not-Contact suppression table.

## 2. Environment Variables & Secrets Checklist
All secrets are stored strictly in Cloudflare Pages Encrypted Secrets (never committed to GitHub):

| Secret Name | Required? | Purpose |
| :--- | :---: | :--- |
| `DB` (D1 Binding) | **Yes** | Configured in `wrangler.jsonc` (`grokxseo-client-engine-db`) |
| `SERPER_API_KEY` | Optional | Enables live Google SERP discovery in Employee 01 (Lead Hunter). Without it, public YC startup directory + curated agency pool + CSV import fallback are active. |
| `OPENAI_API_KEY` | Optional | Enables GPT-4o-mini LLM generation in Writer & Closer. Without it, the deterministic commercial copy & Closer engine is active. |
| `ANTHROPIC_API_KEY` | Optional | Enables Claude LLM generation in Writer & Closer. |
| `GEMINI_API_KEY` | Optional | Reserved for Gemini LLM integration. |
| `RESEND_API_KEY` | Optional | Enables explicitly authorized email sending. Without it, human-in-the-loop manual sending is active. |

To set any secret via Wrangler:
```bash
npx wrangler pages secret put OPENAI_API_KEY --project-name=grokxseo-client-engine
npx wrangler pages secret put SERPER_API_KEY --project-name=grokxseo-client-engine
```

## 3. Database Migrations, Backup & Recovery
- **Apply Migrations (Remote D1):**
  ```bash
  npx wrangler d1 migrations apply grokxseo-client-engine-db --remote
  ```
- **SQL Dump Backup (Cloudflare D1 Export):**
  ```bash
  npx wrangler d1 export grokxseo-client-engine-db --remote --output=backups/grokxseo_backup_$(date +%Y%m%d).sql
  ```
- **In-App JSON & Excel-CSV Backups:** Go to **Database Management** → click **Full D1 JSON Backup** or any CSV export (`Leads`, `Audits`, `Outreach`, `Sales`, `Campaigns`, `Jobs Performance`).
- **Restore from SQL Backup:**
  ```bash
  npx wrangler d1 execute grokxseo-client-engine-db --remote --file=backups/grokxseo_backup_YYYYMMDD.sql
  ```

## 4. Known Limitations & Honest Integration Status
- **External Search & LLM APIs:** Unless `SERPER_API_KEY` / `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` are added to Cloudflare Pages secrets, Lead Hunter uses public JSON directories + curated verified agencies + CSV import, and Writer/Closer use the grounded deterministic commercial engine. The **Integrations** tab honestly reports each provider as `CONNECTED` or `NOT CONFIGURED`.
- **Social Profile Verification:** Employee 02 extracts and verifies official social links directly from each prospect's live website HTML (checking brand-slug consistency and recording the exact evidence URL). Social platforms behind login walls (e.g., LinkedIn private pages) are never scraped past login gates; they are verified via official website back-linking and flagged for manual confirmation when handles differ.
- **Human-in-the-Loop Outreach:** No automated bulk email blasts or automated social DMs are enabled. Every outreach draft requires explicit manual approval before logging/sending, and daily manual sending caps (default 15/day) + permanent DNC suppression are enforced server-side.
