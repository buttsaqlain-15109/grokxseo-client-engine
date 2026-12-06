// GrokxSEO AI Client Acquisition & Sales Operating System — Cloudflare Pages Functions API
// All data persisted in Cloudflare D1 (env.DB). Protected by HttpOnly session cookies (PBKDF2 + SHA-256).

import {
  json, normalizeDomain, normalizeUrl, wordCount, randomHex, sha256Hex,
  hashPassword, makeSessionCookie, clearSessionCookie, getSessionUser,
  logActivity, toCsv, parseCsv, isDnc, checkIntegrationStatus,
} from "../_lib/utils.js";
import {
  executeHunterTick, executeAuditorTick, executeWriterTick,
  auditSingleLead, draftSingleLead, analyzeReplyWithCloser,
} from "../_lib/engines.js";

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/api\/?/, "").replace(/\/+$/, "");
  const method = request.method.toUpperCase();

  if (!env.DB) {
    return json({ error: "Cloudflare D1 binding 'DB' is not configured." }, 500);
  }

  try {
    // ===== PUBLIC HEALTH & AUTH ROUTES =====
    if (path === "health" && method === "GET") {
      const dbOk = await env.DB.prepare("SELECT 1 as ok").first();
      return json({ ok: true, database: Boolean(dbOk?.ok), timestamp: new Date().toISOString() });
    }

    if (path === "auth/status" && method === "GET") {
      const userCount = await env.DB.prepare("SELECT COUNT(*) as c FROM users").first();
      const user = await getSessionUser(request, env);
      return json({
        initialized: (userCount?.c || 0) > 0,
        authenticated: Boolean(user),
        user: user ? { id: user.id, email: user.email, name: user.name, role: user.role } : null,
      });
    }

    if (path === "auth/setup" && method === "POST") {
      const userCount = await env.DB.prepare("SELECT COUNT(*) as c FROM users").first();
      if ((userCount?.c || 0) > 0) {
        return json({ error: "Owner account already exists. Please log in." }, 409);
      }
      const body = await request.json();
      const email = String(body.email || "").trim().toLowerCase();
      const name = String(body.name || "Owner").trim();
      const password = String(body.password || "");
      if (!email || !email.includes("@") || password.length < 8) {
        return json({ error: "Valid email and password (min 8 chars) required." }, 400);
      }
      const { hash, salt } = await hashPassword(password);
      const res = await env.DB.prepare(
        `INSERT INTO users (email, name, role, password_hash, password_salt, last_login_at) VALUES (?, ?, 'owner', ?, ?, datetime('now'))`
      ).bind(email, name, hash, salt).run();

      const rawToken = randomHex(32);
      const tokenHash = await sha256Hex(rawToken);
      await env.DB.prepare(
        `INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+14 days'))`
      ).bind(tokenHash, res.meta.last_row_id).run();

      await logActivity(env, { actor_type: "user", actor_name: name, action: "Initialized owner account", entity_type: "user", entity_id: res.meta.last_row_id });
      return json(
        { ok: true, user: { id: res.meta.last_row_id, email, name, role: "owner" } },
        201,
        { "Set-Cookie": makeSessionCookie(rawToken) }
      );
    }

    if (path === "auth/login" && method === "POST") {
      const body = await request.json();
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      const user = await env.DB.prepare(`SELECT * FROM users WHERE email = ?`).bind(email).first();
      if (!user) return json({ error: "Invalid email or password." }, 401);

      const { hash } = await hashPassword(password, user.password_salt);
      if (hash !== user.password_hash) return json({ error: "Invalid email or password." }, 401);

      const rawToken = randomHex(32);
      const tokenHash = await sha256Hex(rawToken);
      await env.DB.prepare(
        `INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+14 days'))`
      ).bind(tokenHash, user.id).run();
      await env.DB.prepare(`UPDATE users SET last_login_at = datetime('now') WHERE id = ?`).bind(user.id).run();

      await logActivity(env, { actor_type: "user", actor_name: user.name, action: "Logged in", entity_type: "user", entity_id: user.id });
      return json(
        { ok: true, user: { id: user.id, email: user.email, name: user.name, role: user.role } },
        200,
        { "Set-Cookie": makeSessionCookie(rawToken) }
      );
    }

    if (path === "auth/logout" && method === "POST") {
      const user = await getSessionUser(request, env);
      if (user) {
        const cookie = (request.headers.get("Cookie") || "").match(/gx_session=([^;]+)/);
        if (cookie) {
          const th = await sha256Hex(decodeURIComponent(cookie[1]));
          await env.DB.prepare(`DELETE FROM sessions WHERE token_hash = ?`).bind(th).run();
        }
      }
      return json({ ok: true }, 200, { "Set-Cookie": clearSessionCookie() });
    }

    // ===== AUTHENTICATION GATE FOR ALL CRM ENDPOINTS =====
    const user = await getSessionUser(request, env);
    if (!user) {
      return json({ error: "Unauthorized. Please log in." }, 401);
    }
    const isWrite = method !== "GET";
    if (isWrite && user.role === "viewer") {
      return json({ error: "Forbidden: viewer role is read-only." }, 403);
    }

    // ===== 1. OVERVIEW METRICS (100% REAL OPERATIONAL D1 COUNTS) =====
    if (path === "overview" && method === "GET") {
      const stats = await env.DB.prepare(`
        SELECT
          (SELECT COUNT(*) FROM leads WHERE record_scope = 'operational') as total_leads,
          (SELECT COUNT(*) FROM leads WHERE record_scope = 'operational' AND website != '') as websites_discovered,
          (SELECT COUNT(*) FROM leads WHERE record_scope = 'operational' AND website_analyzed = 1) as websites_analyzed,
          (SELECT COUNT(*) FROM leads WHERE record_scope = 'operational' AND seo_opportunity_score >= 10) as seo_opportunities,
          (SELECT COUNT(*) FROM leads WHERE record_scope = 'operational' AND backlink_opportunity_score >= 12) as backlink_opportunities,
          (SELECT COUNT(*) FROM leads WHERE record_scope = 'operational' AND (hunter_score >= 70 OR audit_score >= 70)) as commercially_qualified,
          (SELECT COUNT(*) FROM leads WHERE record_scope = 'operational' AND verification_status = 'Approved') as auditor_approved,
          (SELECT COUNT(*) FROM leads WHERE record_scope = 'operational' AND date(created_at) = date('now')) as new_leads_today,
          (SELECT COUNT(*) FROM leads WHERE record_scope = 'operational' AND verification_status IN ('Approved','Approved with limitations')) as verified_leads,
          (SELECT COUNT(*) FROM leads WHERE record_scope = 'operational' AND verification_status = 'Approved') as approved_leads,
          (SELECT COUNT(*) FROM leads WHERE record_scope = 'operational' AND verification_status = 'Rejected') as rejected_leads,
          (SELECT COUNT(*) FROM leads WHERE record_scope = 'operational' AND business_type = 'agency' AND verification_status IN ('Approved','Approved with limitations')) as qualified_agencies,
          (SELECT COUNT(*) FROM leads WHERE record_scope = 'operational' AND business_type = 'direct' AND verification_status IN ('Approved','Approved with limitations')) as qualified_direct,
          (SELECT COUNT(*) FROM leads WHERE record_scope = 'operational' AND (public_email != '' OR contact_page != '')) as available_contacts,
          (SELECT COUNT(*) FROM social_profiles sp JOIN leads l ON l.id = sp.lead_id WHERE l.record_scope = 'operational' AND sp.verification_status = 'verified') as verified_socials,
          (SELECT COUNT(*) FROM outreach_drafts od JOIN leads l ON l.id = od.lead_id WHERE l.record_scope = 'operational') as writer_drafts_ready,
          (SELECT COUNT(*) FROM outreach_drafts od JOIN leads l ON l.id = od.lead_id WHERE l.record_scope = 'operational' AND od.approval_status = 'approved') as messages_approved,
          (SELECT COUNT(*) FROM sent_messages sm JOIN leads l ON l.id = sm.lead_id WHERE l.record_scope = 'operational') as messages_sent,
          (SELECT COUNT(*) FROM sent_messages sm JOIN leads l ON l.id = sm.lead_id WHERE l.record_scope = 'operational' AND date(sm.sent_at) = date('now')) as sent_today,
          (SELECT COUNT(*) FROM replies r JOIN leads l ON l.id = r.lead_id WHERE l.record_scope = 'operational') as replies_received,
          (SELECT COUNT(*) FROM replies r JOIN leads l ON l.id = r.lead_id WHERE l.record_scope = 'operational' AND r.classification NOT IN ('Not interested','Unsubscribe','No response','Not now')) as positive_replies,
          (SELECT COUNT(*) FROM sales_opportunities o JOIN leads l ON l.id = o.lead_id WHERE l.record_scope = 'operational' AND o.stage IN ('meeting_booked','proposal','negotiation','won')) as meetings_booked,
          (SELECT COUNT(*) FROM orders ord JOIN leads l ON l.id = ord.lead_id WHERE l.record_scope = 'operational' AND ord.status IN ('confirmed','in_production','published')) as sales_closed,
          (SELECT COALESCE(SUM(ord.amount_usd), 0) FROM orders ord JOIN leads l ON l.id = ord.lead_id WHERE l.record_scope = 'operational' AND ord.status IN ('confirmed','in_production','published')) as revenue_usd,
          (SELECT COUNT(*) FROM do_not_contact) as dnc_count,
          (SELECT COUNT(*) FROM leads WHERE record_scope = 'test_archive') as archived_records
      `).first();

      const employees = (await env.DB.prepare(`SELECT * FROM ai_employees ORDER BY employee_key`).all()).results || [];
      const activeJobs = (await env.DB.prepare(`SELECT * FROM execution_jobs WHERE record_scope = 'operational' ORDER BY started_at DESC LIMIT 10`).all()).results || [];
      const campaigns = (await env.DB.prepare(`SELECT * FROM campaigns WHERE record_scope = 'operational' ORDER BY id DESC LIMIT 10`).all()).results || [];
      const recentActivity = (await env.DB.prepare(`SELECT * FROM activity_logs ORDER BY id DESC LIMIT 12`).all()).results || [];
      const limitRow = await env.DB.prepare(`SELECT value_json FROM system_settings WHERE key = 'daily_manual_send_limit'`).first();
      const dailyLimit = limitRow ? JSON.parse(limitRow.value_json).limit : 15;

      // Enrich each employee card with live latest operational job metrics
      const empEnriched = employees.map((e) => {
        const latestJob = activeJobs.find((j) => j.employee_key === e.employee_key) || null;
        return {
          ...e,
          current_job: latestJob,
          tasks_completed: latestJob?.completed_qty || 0,
          tasks_remaining: latestJob ? Math.max(0, latestJob.requested_qty - latestJob.completed_qty) : 0,
          errors: latestJob?.failed_qty || 0,
          last_activity: latestJob?.last_activity_at || e.updated_at,
        };
      });

      const convRate = stats.messages_sent > 0 ? Number(((stats.sales_closed / stats.messages_sent) * 100).toFixed(1)) : 0;
      return json({
        stats: { ...stats, outreach_drafts: stats.writer_drafts_ready, conversion_rate: convRate, daily_send_limit: dailyLimit },
        employees: empEnriched,
        activeJobs,
        campaigns,
        recentActivity,
      });
    }

    // ===== 2. LEADS CRM =====
    if (path === "leads" && method === "GET") {
      const q = (url.searchParams.get("q") || "").trim().toLowerCase();
      const status = url.searchParams.get("status") || "";
      const type = url.searchParams.get("type") || "";
      const country = url.searchParams.get("country") || "";
      const stage = url.searchParams.get("stage") || "";
      const campaignId = url.searchParams.get("campaign_id") || "";
      const minScore = parseInt(url.searchParams.get("min_score") || "0", 10) || 0;
      const limit = Math.min(250, parseInt(url.searchParams.get("limit") || "100", 10) || 100);

      const includeArchive = url.searchParams.get("include_archive") === "1";
      const where = includeArchive ? ["1=1"] : ["l.record_scope = 'operational'"];
      const binds = [];
      if (q) {
        where.push(`(LOWER(l.company_name) LIKE ? OR LOWER(l.domain) LIKE ? OR LOWER(l.industry) LIKE ? OR LOWER(l.public_email) LIKE ? OR LOWER(l.decision_maker) LIKE ?)`);
        const like = `%${q}%`;
        binds.push(like, like, like, like, like);
      }
      if (status) { where.push(`l.verification_status = ?`); binds.push(status); }
      if (type) { where.push(`l.business_type = ?`); binds.push(type); }
      if (country) { where.push(`l.country LIKE ?`); binds.push(`%${country}%`); }
      if (stage) { where.push(`l.sales_stage = ?`); binds.push(stage); }
      if (campaignId) { where.push(`l.campaign_id = ?`); binds.push(Number(campaignId)); }
      if (minScore > 0) { where.push(`l.audit_score >= ?`); binds.push(minScore); }

      const rows = (await env.DB.prepare(
        `SELECT l.*,
          (SELECT COUNT(*) FROM social_profiles sp WHERE sp.lead_id = l.id AND sp.verification_status = 'verified') as social_count,
          (SELECT id FROM outreach_drafts od WHERE od.lead_id = l.id ORDER BY od.version_num DESC LIMIT 1) as latest_draft_id,
          (SELECT approval_status FROM outreach_drafts od WHERE od.lead_id = l.id ORDER BY od.version_num DESC LIMIT 1) as latest_draft_status,
          (SELECT initial_email FROM outreach_drafts od WHERE od.lead_id = l.id ORDER BY od.version_num DESC LIMIT 1) as latest_email_preview,
          (SELECT email_subject FROM outreach_drafts od WHERE od.lead_id = l.id ORDER BY od.version_num DESC LIMIT 1) as latest_email_subject,
          (SELECT finding_text FROM audit_findings af WHERE af.lead_id = l.id ORDER BY af.id DESC LIMIT 1) as latest_finding
         FROM leads l
         WHERE ${where.join(" AND ")}
         ORDER BY l.id DESC LIMIT ?`
      ).bind(...binds, limit).all()).results || [];

      return json({ leads: rows, count: rows.length });
    }

    if (path === "leads" && method === "POST") {
      const b = await request.json();
      const companyName = String(b.company_name || "").trim();
      const website = normalizeUrl(b.website || "");
      const domain = normalizeDomain(website);
      if (!companyName || !domain) return json({ error: "company_name and valid website are required." }, 400);

      const dnc = await isDnc(env, domain, b.public_email);
      if (dnc) return json({ error: `Domain/email is on Do-Not-Contact list (${dnc.reason}).` }, 409);

      const exists = await env.DB.prepare(`SELECT id FROM leads WHERE domain = ?`).bind(domain).first();
      if (exists) return json({ error: "Duplicate domain already exists in CRM.", existing_id: exists.id }, 409);

      await env.DB.prepare(
        `INSERT OR IGNORE INTO companies (name, domain, website, industry, business_type, country, location, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(companyName, domain, website, b.industry || "", b.business_type === "agency" ? "agency" : "direct", b.country || "United States", b.location || "", b.company_description || "").run();
      const comp = await env.DB.prepare(`SELECT id FROM companies WHERE domain = ?`).bind(domain).first();

      const leadUid = `GX-${randomHex(4).toUpperCase()}`;
      const ins = await env.DB.prepare(
        `INSERT INTO leads (
          lead_uid, company_id, campaign_id, company_name, domain, website, industry, business_type,
          country, location, company_description, decision_maker, designation, public_email, contact_page,
          research_source_url, buying_intent, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(
        leadUid, comp.id, b.campaign_id || null, companyName, domain, website,
        b.industry || "", b.business_type === "agency" ? "agency" : "direct",
        b.country || "United States", b.location || "", b.company_description || "",
        b.decision_maker || "", b.designation || "", b.public_email || "", b.contact_page || "",
        b.research_source_url || website, b.buying_intent || "medium", b.notes || ""
      ).run();

      await logActivity(env, { actor_type: "user", actor_name: user.name, action: `Added lead ${companyName} (${domain})`, entity_type: "lead", entity_id: ins.meta.last_row_id });
      return json({ ok: true, id: ins.meta.last_row_id, lead_uid: leadUid }, 201);
    }

    if (path === "leads/bulk-status" && method === "POST") {
      const b = await request.json();
      const ids = Array.isArray(b.ids) ? b.ids.map(Number).filter(Boolean) : [];
      if (ids.length === 0) return json({ error: "No lead IDs provided." }, 400);
      const validStatuses = ["new", "Approved", "Approved with limitations", "Needs review", "Rejected", "Duplicate", "Unverified", "Do Not Contact"];
      if (!validStatuses.includes(b.verification_status)) return json({ error: "Invalid verification_status." }, 400);

      for (const id of ids) {
        if (b.verification_status === "Do Not Contact") {
          const lead = await env.DB.prepare(`SELECT domain, public_email, company_name FROM leads WHERE id = ?`).bind(id).first();
          if (lead) {
            await env.DB.prepare(`INSERT OR IGNORE INTO do_not_contact (domain, email, company_name, reason, source) VALUES (?, ?, ?, 'Bulk DNC update', 'bulk_ui')`).bind(lead.domain, lead.public_email || null, lead.company_name).run();
            await env.DB.prepare(`UPDATE leads SET is_dnc = 1, verification_status = 'Do Not Contact', outreach_status = 'do_not_contact', sales_stage = 'do_not_contact', updated_at = datetime('now') WHERE id = ?`).bind(id).run();
          }
        } else {
          await env.DB.prepare(`UPDATE leads SET verification_status = ?, updated_at = datetime('now'), last_activity_at = datetime('now') WHERE id = ? AND is_dnc = 0`).bind(b.verification_status, id).run();
        }
      }
      await logActivity(env, { actor_type: "user", actor_name: user.name, action: `Bulk updated ${ids.length} leads to '${b.verification_status}'`, entity_type: "lead", details: { ids } });
      return json({ ok: true, updated: ids.length });
    }

    // Lead detail, patch, DNC, single audit, single draft
    const leadMatch = path.match(/^leads\/(\d+)(?:\/(dnc|audit|draft))?$/);
    if (leadMatch) {
      const leadId = Number(leadMatch[1]);
      const sub = leadMatch[2] || "";

      if (!sub && method === "GET") {
        const lead = await env.DB.prepare(`SELECT * FROM leads WHERE id = ?`).bind(leadId).first();
        if (!lead) return json({ error: "Lead not found." }, 404);
        const contacts = (await env.DB.prepare(`SELECT * FROM contacts WHERE lead_id = ? ORDER BY id DESC`).bind(leadId).all()).results || [];
        const decisionMakers = (await env.DB.prepare(`SELECT * FROM decision_makers WHERE lead_id = ? ORDER BY id DESC`).bind(leadId).all()).results || [];
        const socials = (await env.DB.prepare(`SELECT * FROM social_profiles WHERE lead_id = ? ORDER BY platform`).bind(leadId).all()).results || [];
        const sources = (await env.DB.prepare(`SELECT * FROM research_sources WHERE lead_id = ? ORDER BY id DESC`).bind(leadId).all()).results || [];
        const websiteAnalyses = (await env.DB.prepare(`SELECT * FROM website_analyses WHERE lead_id = ? ORDER BY version_num DESC`).bind(leadId).all()).results || [];
        const seoAnalyses = (await env.DB.prepare(`SELECT * FROM seo_analyses WHERE lead_id = ? ORDER BY version_num DESC`).bind(leadId).all()).results || [];
        const backlinkAnalyses = (await env.DB.prepare(`SELECT * FROM backlink_analyses WHERE lead_id = ? ORDER BY version_num DESC`).bind(leadId).all()).results || [];
        const outreachBriefs = (await env.DB.prepare(`SELECT * FROM outreach_briefs WHERE lead_id = ? ORDER BY version_num DESC`).bind(leadId).all()).results || [];
        const audits = (await env.DB.prepare(`SELECT * FROM audit_reports WHERE lead_id = ? ORDER BY version_num DESC`).bind(leadId).all()).results || [];
        const findings = (await env.DB.prepare(`SELECT * FROM audit_findings WHERE lead_id = ? ORDER BY id DESC`).bind(leadId).all()).results || [];
        const drafts = (await env.DB.prepare(`SELECT * FROM outreach_drafts WHERE lead_id = ? ORDER BY version_num DESC`).bind(leadId).all()).results || [];
        const sent = (await env.DB.prepare(`SELECT * FROM sent_messages WHERE lead_id = ? ORDER BY id DESC`).bind(leadId).all()).results || [];
        const replies = (await env.DB.prepare(`SELECT * FROM replies WHERE lead_id = ? ORDER BY id DESC`).bind(leadId).all()).results || [];
        const opportunities = (await env.DB.prepare(`SELECT * FROM sales_opportunities WHERE lead_id = ? ORDER BY id DESC`).bind(leadId).all()).results || [];
        const orders = (await env.DB.prepare(`SELECT * FROM orders WHERE lead_id = ? ORDER BY id DESC`).bind(leadId).all()).results || [];
        const history = (await env.DB.prepare(`SELECT * FROM activity_logs WHERE entity_type = 'lead' AND entity_id = ? ORDER BY id DESC LIMIT 40`).bind(String(leadId)).all()).results || [];
        return json({ lead, contacts, decisionMakers, socials, sources, websiteAnalyses, seoAnalyses, backlinkAnalyses, outreachBriefs, audits, findings, drafts, sent, replies, opportunities, orders, history });
      }

      if (!sub && method === "PATCH") {
        const b = await request.json();
        const allowed = ["company_name", "industry", "business_type", "country", "location", "decision_maker", "designation", "public_email", "contact_page", "verification_status", "commercial_fit", "buying_intent", "sales_stage", "next_action", "notes"];
        const sets = [];
        const vals = [];
        for (const k of allowed) {
          if (b[k] !== undefined) { sets.push(`${k} = ?`); vals.push(b[k]); }
        }
        if (sets.length === 0) return json({ error: "No updatable fields provided." }, 400);
        sets.push("updated_at = datetime('now')", "last_activity_at = datetime('now')");
        await env.DB.prepare(`UPDATE leads SET ${sets.join(", ")} WHERE id = ?`).bind(...vals, leadId).run();
        await logActivity(env, { actor_type: "user", actor_name: user.name, action: `Updated lead #${leadId}`, entity_type: "lead", entity_id: leadId, details: b });
        return json({ ok: true });
      }

      if (sub === "dnc" && method === "POST") {
        const b = await request.json().catch(() => ({}));
        const lead = await env.DB.prepare(`SELECT * FROM leads WHERE id = ?`).bind(leadId).first();
        if (!lead) return json({ error: "Lead not found." }, 404);
        const reason = String(b.reason || "Marked Do Not Contact by owner").trim();
        await env.DB.prepare(
          `INSERT OR IGNORE INTO do_not_contact (domain, email, company_name, reason, source) VALUES (?, ?, ?, ?, 'owner_manual')`
        ).bind(lead.domain, lead.public_email || null, lead.company_name, reason).run();
        await env.DB.prepare(
          `UPDATE leads SET is_dnc = 1, verification_status = 'Do Not Contact', outreach_status = 'do_not_contact',
           sales_stage = 'do_not_contact', next_action = 'Suppressed — Do Not Contact', updated_at = datetime('now'), last_activity_at = datetime('now') WHERE id = ?`
        ).bind(leadId).run();
        await logActivity(env, { actor_type: "user", actor_name: user.name, action: `Marked ${lead.company_name} as Do Not Contact`, entity_type: "lead", entity_id: leadId, details: { reason } });
        return json({ ok: true, dnc: true });
      }

      if (sub === "audit" && method === "POST") {
        const res = await auditSingleLead(env, leadId);
        await logActivity(env, { actor_type: "auditor", actor_name: "Employee 02 — Auditor", action: `Audited lead #${leadId} (score ${res.total_score}/100, ${res.final_status})`, entity_type: "lead", entity_id: leadId, details: res });
        return json({ ok: true, audit: res });
      }

      if (sub === "draft" && method === "POST") {
        const b = await request.json().catch(() => ({}));
        const res = await draftSingleLead(env, leadId, b.template_type || "");
        await logActivity(env, { actor_type: "writer", actor_name: "Employee 03 — Writer", action: `Generated outreach draft v${res.version_num} for lead #${leadId}`, entity_type: "lead", entity_id: leadId, details: res });
        return json({ ok: true, draft: res });
      }
    }

    // ===== 3. REAL EXECUTION JOBS (START / PAUSE / RESUME / STOP / CANCEL / TICK) =====
    if (path === "jobs" && method === "GET") {
      const emp = url.searchParams.get("employee") || "";
      const rows = emp
        ? (await env.DB.prepare(`SELECT * FROM execution_jobs WHERE record_scope = 'operational' AND employee_key = ? ORDER BY started_at DESC LIMIT 30`).bind(emp).all()).results
        : (await env.DB.prepare(`SELECT * FROM execution_jobs WHERE record_scope = 'operational' ORDER BY started_at DESC LIMIT 40`).all()).results;
      return json({ jobs: rows || [] });
    }

    if (path === "jobs/start" && method === "POST") {
      const b = await request.json();
      const employee = String(b.employee_key || "").trim();
      if (!["hunter", "auditor", "writer"].includes(employee)) {
        return json({ error: "employee_key must be 'hunter', 'auditor', or 'writer'." }, 400);
      }
      const requestedQty = Math.min(200, Math.max(1, parseInt(b.requested_qty || "20", 10) || 20));
      const jobId = `JOB-${employee.toUpperCase()}-${Date.now().toString(36).toUpperCase()}-${randomHex(2).toUpperCase()}`;
      const config = {
        country: b.country || "United States",
        industry: b.industry || "Any",
        business_type: b.business_type || "direct",
        company_size: b.company_size || "any",
        buying_intent: b.buying_intent || "medium",
        template_type: b.template_type || "",
      };

      await env.DB.prepare(
        `INSERT INTO execution_jobs (id, employee_key, campaign_id, status, requested_qty, config_json) VALUES (?, ?, ?, 'running', ?, ?)`
      ).bind(jobId, employee, b.campaign_id || null, requestedQty, JSON.stringify(config)).run();
      await env.DB.prepare(`UPDATE ai_employees SET status = 'running', updated_at = datetime('now') WHERE employee_key = ?`).bind(employee).run();

      await logActivity(env, {
        actor_type: employee,
        actor_name: `Employee (${employee})`,
        action: `Started job ${jobId} (requested ${requestedQty})`,
        entity_type: "job",
        entity_id: jobId,
        details: config,
      });

      const job = await env.DB.prepare(`SELECT * FROM execution_jobs WHERE id = ?`).bind(jobId).first();
      return json({ ok: true, job }, 201);
    }

    const jobMatch = path.match(/^jobs\/([^/]+)\/(tick|pause|resume|stop|cancel)$/);
    if (jobMatch && method === "POST") {
      const jobId = jobMatch[1];
      const action = jobMatch[2];
      const job = await env.DB.prepare(`SELECT * FROM execution_jobs WHERE id = ?`).bind(jobId).first();
      if (!job) return json({ error: "Job not found." }, 404);

      if (action === "pause") {
        if (job.status !== "running") return json({ ok: true, job });
        await env.DB.prepare(`UPDATE execution_jobs SET status = 'paused', paused_at = datetime('now'), last_activity_at = datetime('now') WHERE id = ?`).bind(jobId).run();
        await env.DB.prepare(`UPDATE ai_employees SET status = 'paused', updated_at = datetime('now') WHERE employee_key = ?`).bind(job.employee_key).run();
        await logActivity(env, { actor_type: "user", actor_name: user.name, action: `Paused job ${jobId} at ${job.completed_qty}/${job.requested_qty}`, entity_type: "job", entity_id: jobId });
      } else if (action === "resume") {
        if (job.status !== "paused") return json({ error: `Cannot resume job in status '${job.status}'.` }, 400);
        await env.DB.prepare(`UPDATE execution_jobs SET status = 'running', last_activity_at = datetime('now') WHERE id = ?`).bind(jobId).run();
        await env.DB.prepare(`UPDATE ai_employees SET status = 'running', updated_at = datetime('now') WHERE employee_key = ?`).bind(job.employee_key).run();
        await logActivity(env, { actor_type: "user", actor_name: user.name, action: `Resumed job ${jobId} from checkpoint ${job.checkpoint_cursor}`, entity_type: "job", entity_id: jobId });
      } else if (action === "stop" || action === "cancel") {
        const nextSt = action === "stop" ? "stopped" : "cancelled";
        await env.DB.prepare(`UPDATE execution_jobs SET status = ?, completed_at = datetime('now'), last_activity_at = datetime('now') WHERE id = ?`).bind(nextSt, jobId).run();
        await env.DB.prepare(`UPDATE ai_employees SET status = 'idle', updated_at = datetime('now') WHERE employee_key = ?`).bind(job.employee_key).run();
        await logActivity(env, { actor_type: "user", actor_name: user.name, action: `${nextSt.toUpperCase()} job ${jobId} (preserved ${job.completed_qty} completed items)`, entity_type: "job", entity_id: jobId });
      } else if (action === "tick") {
        if (job.status !== "running") {
          return json({ ok: true, job, skipped_tick: true });
        }
        const b = await request.json().catch(() => ({}));
        const batchSize = Math.min(10, Math.max(1, parseInt(b.batch_size || (job.employee_key === "auditor" ? "3" : "5"), 10)));
        if (job.employee_key === "hunter") await executeHunterTick(env, job, batchSize);
        else if (job.employee_key === "auditor") await executeAuditorTick(env, job, batchSize);
        else if (job.employee_key === "writer") await executeWriterTick(env, job, batchSize);
      }

      const updated = await env.DB.prepare(`SELECT * FROM execution_jobs WHERE id = ?`).bind(jobId).first();
      return json({ ok: true, job: updated });
    }

    // ===== 4. DRAFTS APPROVAL & MANUAL SENDING =====
    const draftMatch = path.match(/^drafts\/(\d+)(?:\/(approve|reject))?$/);
    if (draftMatch) {
      const draftId = Number(draftMatch[1]);
      const action = draftMatch[2] || "";
      const draft = await env.DB.prepare(`SELECT * FROM outreach_drafts WHERE id = ?`).bind(draftId).first();
      if (!draft) return json({ error: "Draft not found." }, 404);

      if (!action && method === "PATCH") {
        const b = await request.json();
        const subj = b.email_subject ?? draft.email_subject;
        const email = b.initial_email ?? draft.initial_email;
        await env.DB.prepare(
          `UPDATE outreach_drafts SET email_subject = ?, initial_email = ?, linkedin_connect = ?, linkedin_followup = ?, short_contact_msg = ?, second_followup = ?, word_count = ? WHERE id = ?`
        ).bind(subj, email, b.linkedin_connect ?? draft.linkedin_connect, b.linkedin_followup ?? draft.linkedin_followup, b.short_contact_msg ?? draft.short_contact_msg, b.second_followup ?? draft.second_followup, wordCount(email), draftId).run();
        return json({ ok: true });
      }
      if (action === "approve" && method === "POST") {
        const lead = await env.DB.prepare(`SELECT is_dnc, company_name FROM leads WHERE id = ?`).bind(draft.lead_id).first();
        if (lead?.is_dnc) return json({ error: "Cannot approve draft for Do-Not-Contact lead." }, 409);
        await env.DB.prepare(`UPDATE outreach_drafts SET approval_status = 'approved', approved_by = ?, approved_at = datetime('now') WHERE id = ?`).bind(user.name, draftId).run();
        await env.DB.prepare(`UPDATE leads SET outreach_status = 'approved', next_action = 'Ready for manual send', last_activity_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`).bind(draft.lead_id).run();
        await logActivity(env, { actor_type: "user", actor_name: user.name, action: `Approved outreach draft #${draftId} for ${lead?.company_name}`, entity_type: "lead", entity_id: draft.lead_id });
        return json({ ok: true });
      }
      if (action === "reject" && method === "POST") {
        await env.DB.prepare(`UPDATE outreach_drafts SET approval_status = 'rejected' WHERE id = ?`).bind(draftId).run();
        return json({ ok: true });
      }
    }

    if (path === "messages/send" && method === "POST") {
      const b = await request.json();
      const leadId = Number(b.lead_id);
      const draftId = b.draft_id ? Number(b.draft_id) : null;
      const lead = await env.DB.prepare(`SELECT * FROM leads WHERE id = ?`).bind(leadId).first();
      if (!lead) return json({ error: "Lead not found." }, 404);
      if (lead.is_dnc) return json({ error: "Blocked: lead is marked Do Not Contact." }, 409);

      if (draftId) {
        const draft = await env.DB.prepare(`SELECT * FROM outreach_drafts WHERE id = ?`).bind(draftId).first();
        if (!draft || draft.approval_status !== "approved") {
          return json({ error: "Draft must be explicitly approved before sending." }, 400);
        }
      }

      // Enforce daily manual send limit
      const limitRow = await env.DB.prepare(`SELECT value_json FROM system_settings WHERE key = 'daily_manual_send_limit'`).first();
      const dailyLimit = limitRow ? JSON.parse(limitRow.value_json).limit : 15;
      const sentToday = await env.DB.prepare(`SELECT COUNT(*) as c FROM sent_messages WHERE date(sent_at) = date('now')`).first();
      if ((sentToday?.c || 0) >= dailyLimit && !b.override_limit) {
        return json({ error: `Daily manual outreach limit (${dailyLimit}/day) reached. Protect inbox reputation.` }, 429);
      }

      const recipient = String(b.recipient || lead.public_email || lead.contact_page || lead.website).trim();
      const ins = await env.DB.prepare(
        `INSERT INTO sent_messages (lead_id, draft_id, campaign_id, channel, recipient, subject, body, sent_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(leadId, draftId, lead.campaign_id || null, b.channel || "email", recipient, b.subject || "", b.body || "", user.name).run();

      await env.DB.prepare(
        `UPDATE leads SET outreach_status = 'sent', sales_stage = CASE WHEN sales_stage IN ('lead','qualified') THEN 'contacted' ELSE sales_stage END,
         next_action = 'Await reply', last_activity_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`
      ).bind(leadId).run();

      await logActivity(env, { actor_type: "user", actor_name: user.name, action: `Logged manual ${b.channel || "email"} sent to ${lead.company_name} (${recipient})`, entity_type: "lead", entity_id: leadId });
      return json({ ok: true, sent_message_id: ins.meta.last_row_id }, 201);
    }

    // ===== 5. EMPLOYEE 04 CLOSER =====
    if (path === "closer/analyze" && method === "POST") {
      const b = await request.json();
      const leadId = Number(b.lead_id);
      const rawReply = String(b.raw_reply || "").trim();
      if (!leadId || !rawReply) return json({ error: "lead_id and raw_reply are required." }, 400);
      const result = await analyzeReplyWithCloser(env, leadId, rawReply);
      return json({ ok: true, result }, 201);
    }

    if (path === "closer/replies" && method === "GET") {
      const rows = (await env.DB.prepare(
        `SELECT r.*, l.company_name, l.domain, l.business_type, l.public_email
         FROM replies r JOIN leads l ON l.id = r.lead_id ORDER BY r.id DESC LIMIT 50`
      ).all()).results || [];
      return json({ replies: rows });
    }

    // ===== 6. CAMPAIGNS, OPPORTUNITIES, ORDERS =====
    if (path === "campaigns" && method === "GET") {
      const rows = (await env.DB.prepare(
        `SELECT c.*,
          (SELECT COUNT(*) FROM leads l WHERE l.campaign_id = c.id AND l.record_scope = 'operational') as lead_count,
          (SELECT COUNT(*) FROM sent_messages sm WHERE sm.campaign_id = c.id) as sent_count
         FROM campaigns c WHERE c.record_scope = 'operational' ORDER BY c.id DESC`
      ).all()).results || [];
      return json({ campaigns: rows });
    }

    if (path === "campaigns" && method === "POST") {
      const b = await request.json();
      if (!b.name) return json({ error: "Campaign name required." }, 400);
      const ins = await env.DB.prepare(
        `INSERT INTO campaigns (name, target_type, country, industry, daily_limit, requested_qty, min_score, status, notes, record_scope)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'paused', ?, 'operational')`
      ).bind(
        b.name, b.target_type || "mixed", b.country || "United States", b.industry || "Any",
        Number(b.daily_limit || 15), Number(b.requested_qty || 20), Number(b.min_score || 70), b.notes || ""
      ).run();
      await logActivity(env, { actor_type: "user", actor_name: user.name, action: `Created campaign '${b.name}' (qty=${b.requested_qty || 20}, min_score=${b.min_score || 70})`, entity_type: "campaign", entity_id: ins.meta.last_row_id });
      return json({ ok: true, id: ins.meta.last_row_id }, 201);
    }

    const campAct = path.match(/^campaigns\/(\d+)\/(start|pause|stop)$/);
    if (campAct && method === "POST") {
      const cid = Number(campAct[1]);
      const act = campAct[2];
      const camp = await env.DB.prepare(`SELECT * FROM campaigns WHERE id = ?`).bind(cid).first();
      if (!camp) return json({ error: "Campaign not found." }, 404);
      if (act === "start") {
        await env.DB.prepare(`UPDATE campaigns SET status = 'active' WHERE id = ?`).bind(cid).run();
        const jobId = `JOB-HUNTER-${Date.now().toString(36).toUpperCase()}-${randomHex(2).toUpperCase()}`;
        const cfg = { country: camp.country, industry: camp.industry, business_type: camp.target_type, min_score: camp.min_score || 70 };
        await env.DB.prepare(
          `INSERT INTO execution_jobs (id, employee_key, campaign_id, status, requested_qty, config_json, record_scope) VALUES (?, 'hunter', ?, 'running', ?, ?, 'operational')`
        ).bind(jobId, cid, camp.requested_qty || 20, JSON.stringify(cfg)).run();
        await env.DB.prepare(`UPDATE ai_employees SET status = 'running', updated_at = datetime('now') WHERE employee_key = 'hunter'`).run();
        const job = await env.DB.prepare(`SELECT * FROM execution_jobs WHERE id = ?`).bind(jobId).first();
        await logActivity(env, { actor_type: "user", actor_name: user.name, action: `Started campaign '${camp.name}' -> job ${jobId}`, entity_type: "campaign", entity_id: cid });
        return json({ ok: true, job });
      } else {
        const nextC = act === "pause" ? "paused" : "completed";
        const nextJ = act === "pause" ? "paused" : "stopped";
        await env.DB.prepare(`UPDATE campaigns SET status = ? WHERE id = ?`).bind(nextC, cid).run();
        await env.DB.prepare(`UPDATE execution_jobs SET status = ?, last_activity_at = datetime('now') WHERE campaign_id = ? AND status IN ('running','paused')`).bind(nextJ, cid).run();
        return json({ ok: true, status: nextC });
      }
    }

    if (path === "opportunities" && method === "GET") {
      const rows = (await env.DB.prepare(
        `SELECT o.*, l.company_name, l.domain, l.business_type FROM sales_opportunities o JOIN leads l ON l.id = o.lead_id ORDER BY o.id DESC`
      ).all()).results || [];
      return json({ opportunities: rows });
    }

    if (path === "opportunities" && method === "POST") {
      const b = await request.json();
      const leadId = Number(b.lead_id);
      if (!leadId) return json({ error: "lead_id required." }, 400);
      const ins = await env.DB.prepare(
        `INSERT INTO sales_opportunities (lead_id, title, stage, estimated_value_usd, placement_count, meeting_at, next_action, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(leadId, b.title || "Editorial Placement Package", b.stage || "meeting_booked", Number(b.estimated_value_usd || 990), Number(b.placement_count || 1), b.meeting_at || "", b.next_action || "15-min strategy call", b.notes || "").run();
      await env.DB.prepare(`UPDATE leads SET sales_stage = ?, last_activity_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`).bind(b.stage || "meeting_booked", leadId).run();
      await logActivity(env, { actor_type: "closer", actor_name: user.name, action: `Created sales opportunity (${b.stage || "meeting_booked"}) for lead #${leadId}`, entity_type: "lead", entity_id: leadId });
      return json({ ok: true, id: ins.meta.last_row_id }, 201);
    }

    if (path === "orders" && method === "GET") {
      const rows = (await env.DB.prepare(
        `SELECT ord.*, l.company_name, l.domain FROM orders ord JOIN leads l ON l.id = ord.lead_id ORDER BY ord.id DESC`
      ).all()).results || [];
      return json({ orders: rows });
    }

    if (path === "orders" && method === "POST") {
      const b = await request.json();
      const leadId = Number(b.lead_id);
      const amount = Number(b.amount_usd || 0);
      if (!leadId || amount <= 0) return json({ error: "lead_id and positive amount_usd required." }, 400);
      const orderRef = `ORD-${Date.now().toString(36).toUpperCase()}`;
      const ins = await env.DB.prepare(
        `INSERT INTO orders (opportunity_id, lead_id, order_ref, service_type, amount_usd, status) VALUES (?, ?, ?, ?, ?, 'confirmed')`
      ).bind(b.opportunity_id || null, leadId, orderRef, b.service_type || "High-Authority Editorial Placement", amount).run();
      await env.DB.prepare(`UPDATE leads SET sales_stage = 'won', next_action = 'Order confirmed — fulfil placement', last_activity_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`).bind(leadId).run();
      await logActivity(env, { actor_type: "closer", actor_name: user.name, action: `Closed order ${orderRef} ($${amount}) for lead #${leadId}`, entity_type: "order", entity_id: ins.meta.last_row_id });
      return json({ ok: true, id: ins.meta.last_row_id, order_ref: orderRef }, 201);
    }

    // ===== 7. ANALYTICS (100% REAL MEASURED OPERATIONAL EMPLOYEE PERFORMANCE) =====
    if (path === "analytics" && method === "GET") {
      const hunter = await env.DB.prepare(`
        SELECT
          (SELECT COUNT(*) FROM leads WHERE record_scope = 'operational') as leads_discovered,
          (SELECT COUNT(*) FROM leads WHERE record_scope = 'operational' AND verification_status != 'Unverified') as valid_businesses,
          (SELECT COALESCE(SUM(skipped_qty), 0) FROM execution_jobs WHERE record_scope = 'operational' AND employee_key = 'hunter') as duplicates_skipped,
          (SELECT COUNT(*) FROM leads WHERE record_scope = 'operational' AND (public_email != '' OR contact_page != '')) as verified_contacts,
          (SELECT COUNT(*) FROM leads WHERE record_scope = 'operational' AND verification_status IN ('Approved','Approved with limitations')) as qualified_leads
      `).first();

      const auditor = await env.DB.prepare(`
        SELECT
          (SELECT COUNT(*) FROM audit_reports a JOIN leads l ON l.id = a.lead_id WHERE l.record_scope = 'operational') as audits_completed,
          (SELECT COUNT(*) FROM leads WHERE record_scope = 'operational' AND verification_status = 'Approved') as approved_count,
          (SELECT COUNT(*) FROM leads WHERE record_scope = 'operational' AND verification_status = 'Rejected') as rejected_count,
          (SELECT ROUND(COALESCE(AVG(a.total_score), 0), 1) FROM audit_reports a JOIN leads l ON l.id = a.lead_id WHERE l.record_scope = 'operational' AND a.total_score > 0) as avg_audit_score,
          (SELECT COUNT(*) FROM audit_findings f JOIN leads l ON l.id = f.lead_id WHERE l.record_scope = 'operational' AND f.is_verified = 1) as verified_findings,
          (SELECT COUNT(*) FROM social_profiles s JOIN leads l ON l.id = s.lead_id WHERE l.record_scope = 'operational' AND s.verification_status = 'verified') as verified_socials
      `).first();

      const writer = await env.DB.prepare(`
        SELECT
          (SELECT COUNT(*) FROM outreach_drafts d JOIN leads l ON l.id = d.lead_id WHERE l.record_scope = 'operational') as drafts_generated,
          (SELECT COUNT(*) FROM outreach_drafts d JOIN leads l ON l.id = d.lead_id WHERE l.record_scope = 'operational' AND d.approval_status = 'approved') as drafts_approved,
          (SELECT COUNT(*) FROM outreach_drafts d JOIN leads l ON l.id = d.lead_id WHERE l.record_scope = 'operational' AND d.approval_status = 'rejected') as drafts_rejected,
          (SELECT COUNT(*) FROM sent_messages m JOIN leads l ON l.id = m.lead_id WHERE l.record_scope = 'operational') as messages_sent
      `).first();

      const closer = await env.DB.prepare(`
        SELECT
          (SELECT COUNT(*) FROM replies r JOIN leads l ON l.id = r.lead_id WHERE l.record_scope = 'operational') as replies_processed,
          (SELECT COUNT(*) FROM replies r JOIN leads l ON l.id = r.lead_id WHERE l.record_scope = 'operational' AND r.classification NOT IN ('Not interested','Unsubscribe','No response','Not now')) as positive_replies,
          (SELECT COUNT(*) FROM sales_opportunities o JOIN leads l ON l.id = o.lead_id WHERE l.record_scope = 'operational' AND o.stage IN ('meeting_booked','proposal','negotiation','won')) as meetings_booked,
          (SELECT COUNT(*) FROM sales_opportunities o JOIN leads l ON l.id = o.lead_id WHERE l.record_scope = 'operational') as opportunities_created,
          (SELECT COUNT(*) FROM orders ord JOIN leads l ON l.id = ord.lead_id WHERE l.record_scope = 'operational' AND ord.status IN ('confirmed','in_production','published')) as deals_closed,
          (SELECT COALESCE(SUM(ord.amount_usd), 0) FROM orders ord JOIN leads l ON l.id = ord.lead_id WHERE l.record_scope = 'operational' AND ord.status IN ('confirmed','in_production','published')) as revenue_usd
      `).first();

      return json({ hunter, auditor, writer, closer });
    }

    // ===== 8. ACTIVITY LOGS, DNC, PROMPTS, INTEGRATIONS, SETTINGS =====
    if (path === "activity" && method === "GET") {
      const limit = Math.min(200, parseInt(url.searchParams.get("limit") || "80", 10) || 80);
      const rows = (await env.DB.prepare(`SELECT * FROM activity_logs ORDER BY id DESC LIMIT ?`).bind(limit).all()).results || [];
      return json({ logs: rows });
    }

    if (path === "dnc" && method === "GET") {
      const rows = (await env.DB.prepare(`SELECT * FROM do_not_contact ORDER BY id DESC`).all()).results || [];
      return json({ records: rows });
    }

    if (path === "prompts" && method === "GET") {
      const employees = (await env.DB.prepare(`SELECT * FROM ai_employees ORDER BY employee_key`).all()).results || [];
      const versions = (await env.DB.prepare(`SELECT * FROM prompt_versions ORDER BY employee_key, version_num DESC`).all()).results || [];
      return json({ employees, versions });
    }

    const promptMatch = path.match(/^prompts\/(hunter|auditor|writer|closer)\/(version|restore)$/);
    if (promptMatch && method === "POST") {
      const emp = promptMatch[1];
      const act = promptMatch[2];
      const b = await request.json();
      if (act === "version") {
        const text = String(b.prompt_text || "").trim();
        if (!text) return json({ error: "prompt_text required." }, 400);
        const cur = await env.DB.prepare(`SELECT COALESCE(MAX(version_num), 0) as v FROM prompt_versions WHERE employee_key = ?`).bind(emp).first();
        const nextV = (cur?.v || 0) + 1;
        await env.DB.prepare(`INSERT INTO prompt_versions (employee_key, version_num, prompt_text, change_note, created_by) VALUES (?, ?, ?, ?, ?)`).bind(emp, nextV, text, b.change_note || `Saved v${nextV}`, user.name).run();
        await env.DB.prepare(`UPDATE ai_employees SET active_prompt_version = ?, updated_at = datetime('now') WHERE employee_key = ?`).bind(nextV, emp).run();
        await logActivity(env, { actor_type: "user", actor_name: user.name, action: `Saved prompt v${nextV} for ${emp}`, entity_type: "prompt", entity_id: emp });
        return json({ ok: true, version_num: nextV }, 201);
      } else {
        const ver = Number(b.version_num);
        const exists = await env.DB.prepare(`SELECT id FROM prompt_versions WHERE employee_key = ? AND version_num = ?`).bind(emp, ver).first();
        if (!exists) return json({ error: "Prompt version not found." }, 404);
        await env.DB.prepare(`UPDATE ai_employees SET active_prompt_version = ?, updated_at = datetime('now') WHERE employee_key = ?`).bind(ver, emp).run();
        await logActivity(env, { actor_type: "user", actor_name: user.name, action: `Restored prompt v${ver} for ${emp}`, entity_type: "prompt", entity_id: emp });
        return json({ ok: true, active_prompt_version: ver });
      }
    }

    if (path === "integrations" && method === "GET") {
      return json({ integrations: await checkIntegrationStatus(env) });
    }

    if (path === "settings" && method === "GET") {
      const rows = (await env.DB.prepare(`SELECT * FROM system_settings`).all()).results || [];
      const map = {};
      for (const r of rows) map[r.key] = JSON.parse(r.value_json);
      return json({ settings: map });
    }

    if (path === "settings" && method === "PATCH") {
      const b = await request.json();
      for (const [k, v] of Object.entries(b)) {
        await env.DB.prepare(
          `INSERT INTO system_settings (key, value_json, updated_at) VALUES (?, ?, datetime('now'))
           ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = datetime('now')`
        ).bind(k, JSON.stringify(v)).run();
      }
      await logActivity(env, { actor_type: "user", actor_name: user.name, action: "Updated system settings", entity_type: "settings" });
      return json({ ok: true });
    }

    // ===== 9. CSV IMPORT (WITH DUPLICATE & DNC PROTECTION) =====
    if (path === "import/csv" && method === "POST") {
      const b = await request.json();
      const csvText = String(b.csv || "");
      const records = parseCsv(csvText);
      if (records.length === 0) return json({ error: "No valid CSV rows found." }, 400);

      let imported = 0, duplicates = 0, dncSkipped = 0;
      for (const r of records.slice(0, 500)) {
        const name = r.company_name || r.company || r.business || "";
        const website = normalizeUrl(r.website || r.url || "");
        const domain = normalizeDomain(website);
        if (!name || !domain) continue;
        if (await isDnc(env, domain, r.public_email || r.email || "")) { dncSkipped++; continue; }
        const exists = await env.DB.prepare(`SELECT id FROM leads WHERE domain = ?`).bind(domain).first();
        if (exists) { duplicates++; continue; }

        const btype = (r.business_type || r.type || "").toLowerCase().includes("agency") ? "agency" : "direct";
        await env.DB.prepare(`INSERT OR IGNORE INTO companies (name, domain, website, industry, business_type, country) VALUES (?, ?, ?, ?, ?, ?)`).bind(name, domain, website, r.industry || r.type || "", btype, r.country || "United States").run();
        const comp = await env.DB.prepare(`SELECT id FROM companies WHERE domain = ?`).bind(domain).first();
        await env.DB.prepare(
          `INSERT INTO leads (lead_uid, company_id, campaign_id, company_name, domain, website, industry, business_type, country, public_email, contact_page, research_source_url)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(`GX-${randomHex(4).toUpperCase()}`, comp.id, b.campaign_id || null, name, domain, website, r.industry || r.type || "", btype, r.country || "United States", r.public_email || r.email || "", r.contact_page || "", r.source_link || website).run();
        imported++;
      }
      await logActivity(env, { actor_type: "user", actor_name: user.name, action: `Imported CSV: ${imported} added, ${duplicates} duplicates, ${dncSkipped} DNC skipped`, entity_type: "import" });
      return json({ ok: true, imported, duplicates, dnc_skipped: dncSkipped });
    }

    // ===== 10. EXPORTS (CSV / EXCEL-COMPATIBLE / FULL JSON BACKUP) =====
    const expMatch = path.match(/^export\/(leads|campaigns|audits|outreach|sales|performance|backup_json)$/);
    if (expMatch && method === "GET") {
      const kind = expMatch[1];
      if (kind === "backup_json") {
        const [leads, socials, audits, findings, drafts, sent, replies, opps, orders, dnc] = await Promise.all([
          env.DB.prepare(`SELECT * FROM leads`).all(),
          env.DB.prepare(`SELECT * FROM social_profiles`).all(),
          env.DB.prepare(`SELECT * FROM audit_reports`).all(),
          env.DB.prepare(`SELECT * FROM audit_findings`).all(),
          env.DB.prepare(`SELECT * FROM outreach_drafts`).all(),
          env.DB.prepare(`SELECT * FROM sent_messages`).all(),
          env.DB.prepare(`SELECT * FROM replies`).all(),
          env.DB.prepare(`SELECT * FROM sales_opportunities`).all(),
          env.DB.prepare(`SELECT * FROM orders`).all(),
          env.DB.prepare(`SELECT * FROM do_not_contact`).all(),
        ]);
        return new Response(JSON.stringify({
          exported_at: new Date().toISOString(),
          leads: leads.results, social_profiles: socials.results, audit_reports: audits.results,
          audit_findings: findings.results, outreach_drafts: drafts.results, sent_messages: sent.results,
          replies: replies.results, sales_opportunities: opps.results, orders: orders.results, do_not_contact: dnc.results,
        }, null, 2), {
          headers: { "Content-Type": "application/json", "Content-Disposition": `attachment; filename="grokxseo_d1_backup.json"` },
        });
      }

      let rows = [];
      let headers = [];
      if (kind === "leads") {
        rows = (await env.DB.prepare(
          `SELECT lead_uid, company_name, domain, website, industry, niche, business_type, business_model, country, location,
                  decision_maker, designation, public_email, contact_page, hunter_score, hunter_grade,
                  seo_opportunity_score, backlink_opportunity_score, commercial_suitability_score,
                  audit_score, audit_grade, verification_status, commercial_fit, buying_intent,
                  outreach_status, sales_stage, is_dnc, data_availability, research_source_url, created_at
           FROM leads WHERE record_scope = 'operational' ORDER BY id DESC`
        ).all()).results || [];
        headers = ["lead_uid","company_name","domain","website","industry","niche","business_type","business_model","country","location","decision_maker","designation","public_email","contact_page","hunter_score","hunter_grade","seo_opportunity_score","backlink_opportunity_score","commercial_suitability_score","audit_score","audit_grade","verification_status","commercial_fit","buying_intent","outreach_status","sales_stage","is_dnc","data_availability","research_source_url","created_at"];
      } else if (kind === "audits") {
        rows = (await env.DB.prepare(
          `SELECT a.id, l.company_name, l.domain, a.version_num, a.http_status, a.total_score, a.grade, a.final_status, a.score_explanation, a.audited_at
           FROM audit_reports a JOIN leads l ON l.id = a.lead_id ORDER BY a.id DESC`
        ).all()).results || [];
        headers = ["id","company_name","domain","version_num","http_status","total_score","grade","final_status","score_explanation","audited_at"];
      } else if (kind === "outreach") {
        rows = (await env.DB.prepare(
          `SELECT d.id, l.company_name, l.public_email, d.version_num, d.template_type, d.email_subject, d.initial_email, d.word_count, d.approval_status, d.created_at
           FROM outreach_drafts d JOIN leads l ON l.id = d.lead_id ORDER BY d.id DESC`
        ).all()).results || [];
        headers = ["id","company_name","public_email","version_num","template_type","email_subject","initial_email","word_count","approval_status","created_at"];
      } else if (kind === "sales") {
        rows = (await env.DB.prepare(
          `SELECT o.order_ref, l.company_name, o.service_type, o.amount_usd, o.status, o.closed_at
           FROM orders o JOIN leads l ON l.id = o.lead_id ORDER BY o.id DESC`
        ).all()).results || [];
        headers = ["order_ref","company_name","service_type","amount_usd","status","closed_at"];
      } else if (kind === "campaigns") {
        rows = (await env.DB.prepare(`SELECT id, name, target_type, country, industry, daily_limit, status, created_at FROM campaigns ORDER BY id DESC`).all()).results || [];
        headers = ["id","name","target_type","country","industry","daily_limit","status","created_at"];
      } else {
        rows = (await env.DB.prepare(`SELECT id, employee_key, status, requested_qty, completed_qty, failed_qty, skipped_qty, started_at, completed_at FROM execution_jobs ORDER BY started_at DESC`).all()).results || [];
        headers = ["id","employee_key","status","requested_qty","completed_qty","failed_qty","skipped_qty","started_at","completed_at"];
      }

      const bomCsv = "\uFEFF" + toCsv(headers, rows); // UTF-8 BOM for clean Excel compatibility
      return new Response(bomCsv, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="grokxseo_${kind}.csv"`,
        },
      });
    }

    return json({ error: `Unknown endpoint: ${method} /api/${path}` }, 404);
  } catch (err) {
    return json({ error: String(err?.message || err || "Internal server error") }, 500);
  }
}
