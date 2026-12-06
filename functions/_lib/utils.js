// Core backend utilities: Auth (PBKDF2 + HMAC-SHA256 sessions), D1 helpers, CSV, Validation

export function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

export function normalizeDomain(input = "") {
  let s = String(input || "").trim().toLowerCase();
  if (!s) return "";
  s = s.replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0].split("?")[0].split("#")[0];
  s = s.replace(/:\d+$/, "").trim();
  return s;
}

export function normalizeUrl(input = "") {
  let s = String(input || "").trim();
  if (!s) return "";
  if (!/^https?:\/\//i.test(s)) s = "https://" + s;
  return s;
}

export function wordCount(s = "") {
  return String(s || "").trim().split(/\s+/).filter(Boolean).length;
}

export function randomHex(bytes = 24) {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return [...arr].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function sha256Hex(str) {
  const data = new TextEncoder().encode(str);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function hashPassword(password, salt = null) {
  const useSalt = salt || randomHex(16);
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: new TextEncoder().encode(useSalt),
      iterations: 100000,
      hash: "SHA-256",
    },
    key,
    256
  );
  const hashHex = [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return { hash: hashHex, salt: useSalt };
}

export function parseCookies(request) {
  const header = request.headers.get("Cookie") || "";
  const out = {};
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx > -1) {
      out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return out;
}

export function makeSessionCookie(token, maxAgeSeconds = 60 * 60 * 24 * 14) {
  return `gx_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Secure; Max-Age=${maxAgeSeconds}`;
}

export function clearSessionCookie() {
  return `gx_session=; Path=/; HttpOnly; SameSite=Lax; Secure; Max-Age=0`;
}

export async function getSessionUser(request, env) {
  const cookies = parseCookies(request);
  const authHeader = request.headers.get("Authorization") || "";
  const bearer = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  const rawToken = cookies.gx_session || bearer;
  if (!rawToken) return null;

  const tokenHash = await sha256Hex(rawToken);
  const row = await env.DB.prepare(
    `SELECT u.id, u.email, u.name, u.role, s.expires_at
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > datetime('now')`
  ).bind(tokenHash).first();

  return row || null;
}

export async function logActivity(env, { actor_type = "system", actor_name = "System", action, entity_type = "", entity_id = "", details = {} }) {
  try {
    await env.DB.prepare(
      `INSERT INTO activity_logs (actor_type, actor_name, action, entity_type, entity_id, details_json)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).bind(actor_type, actor_name, action, entity_type, String(entity_id || ""), JSON.stringify(details || {})).run();
  } catch (e) {
    // Never break main request on logging failure
  }
}

export function toCsv(headers, rows) {
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = [headers.map(esc).join(",")];
  for (const r of rows) {
    lines.push(headers.map((h) => esc(r[h])).join(","));
  }
  return lines.join("\n");
}

export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        row.push(field.trim());
        field = "";
      } else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && next === "\n") i++;
        row.push(field.trim());
        if (row.some((c) => c !== "")) rows.push(row);
        row = [];
        field = "";
      } else {
        field += ch;
      }
    }
  }
  if (field !== "" || row.length > 0) {
    row.push(field.trim());
    if (row.some((c) => c !== "")) rows.push(row);
  }
  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.trim().toLowerCase());
  return rows.slice(1).map((cols) => {
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = cols[idx] ?? "";
    });
    return obj;
  });
}

export async function isDnc(env, domain, email = "") {
  const d = normalizeDomain(domain);
  const em = String(email || "").trim().toLowerCase();
  const row = await env.DB.prepare(
    `SELECT id, reason FROM do_not_contact WHERE (domain IS NOT NULL AND domain = ?) OR (? != '' AND LOWER(email) = ?)`
  ).bind(d, em, em).first();
  return row || null;
}

export async function checkIntegrationStatus(env) {
  return [
    {
      provider_key: "cloudflare_d1",
      label: "Cloudflare D1 Relational Database",
      category: "database",
      configured: Boolean(env.DB),
      status: env.DB ? "Connected" : "Missing DB binding",
    },
    {
      provider_key: "yc_directory",
      label: "Public Startup Directory (YC Open Data)",
      category: "research",
      configured: true,
      status: "Active — public JSON source",
    },
    {
      provider_key: "live_http_auditor",
      label: "Live Website & Social HTTP Verifier",
      category: "audit",
      configured: true,
      status: "Active — server-side Cloudflare Worker fetch",
    },
    {
      provider_key: "ahrefs_api",
      label: "Ahrefs Backlink & SEO API",
      category: "seo_data",
      configured: Boolean(env.AHREFS_API_KEY),
      status: env.AHREFS_API_KEY ? "Connected" : "Missing API Key — backlink metrics marked unavailable until connected",
    },
    {
      provider_key: "semrush_api",
      label: "Semrush Domain & Backlink API",
      category: "seo_data",
      configured: Boolean(env.SEMRUSH_API_KEY),
      status: env.SEMRUSH_API_KEY ? "Connected" : "Missing API Key — organic traffic & backlink metrics marked unavailable",
    },
    {
      provider_key: "moz_api",
      label: "Moz Links & DA API",
      category: "seo_data",
      configured: Boolean(env.MOZ_API_KEY),
      status: env.MOZ_API_KEY ? "Connected" : "Missing API Key — DA metrics marked unavailable",
    },
    {
      provider_key: "gsc_api",
      label: "Google Search Console (Authorized Domains Only)",
      category: "seo_data",
      configured: Boolean(env.GSC_SERVICE_ACCOUNT),
      status: env.GSC_SERVICE_ACCOUNT ? "Connected (authorized domains)" : "Disconnected — only for owner-authorized domains",
    },
    {
      provider_key: "pagespeed_api",
      label: "Google PageSpeed Insights API",
      category: "seo_data",
      configured: true,
      status: env.PAGESPEED_API_KEY ? "Connected (API key configured)" : "Connected (public quota — performance data only, not backlinks)",
    },
    {
      provider_key: "serper_search",
      label: "Serper.dev Google Search API",
      category: "research",
      configured: Boolean(env.SERPER_API_KEY),
      status: env.SERPER_API_KEY ? "Configured (live SERP enabled)" : "Not configured — set SERPER_API_KEY secret (public directory + CSV import fallback active)",
    },
    {
      provider_key: "openai_llm",
      label: "OpenAI API",
      category: "ai",
      configured: Boolean(env.OPENAI_API_KEY),
      status: env.OPENAI_API_KEY ? "Configured" : "Not configured — set OPENAI_API_KEY secret (deterministic engine active)",
    },
    {
      provider_key: "anthropic_llm",
      label: "Anthropic Claude API",
      category: "ai",
      configured: Boolean(env.ANTHROPIC_API_KEY),
      status: env.ANTHROPIC_API_KEY ? "Configured" : "Not configured — set ANTHROPIC_API_KEY secret",
    },
    {
      provider_key: "gemini_llm",
      label: "Google Gemini API",
      category: "ai",
      configured: Boolean(env.GEMINI_API_KEY),
      status: env.GEMINI_API_KEY ? "Configured" : "Not configured — set GEMINI_API_KEY secret",
    },
    {
      provider_key: "resend_email",
      label: "Authorized Email Provider (Resend)",
      category: "email",
      configured: Boolean(env.RESEND_API_KEY),
      status: env.RESEND_API_KEY ? "Configured (manual approval required)" : "Not configured — manual human-in-the-loop sending active",
    },
  ];
}
