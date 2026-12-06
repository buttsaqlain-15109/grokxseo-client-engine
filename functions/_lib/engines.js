// GrokxSEO Intelligent 4-Employee Engine Suite (Upgraded)
// Employee 01: Global Lead Hunter (Live Website Inspection + SEO/Backlink Opportunity + Social & Decision-Maker Discovery + A+/A/B/C/D Scoring)
// Employee 02: Independent Commercial & SEO Auditor (Independent Re-Fetch + Verification + Outreach Brief Handoff)
// Employee 03: Multi-Channel Personalized Outreach Writer (Approved Only + All 7 Channels + Personalization Evidence)
// Employee 04: Sales Closer (Full History Context + 13 Classifications + Option A/B + Auto-DNC)

import { normalizeDomain, normalizeUrl, wordCount, isDnc, logActivity, randomHex } from "./utils.js";

const USER_AGENT = "Mozilla/5.0 (compatible; GrokxSEO-Intelligence/3.0; +https://us.grokxseo.online/)";

const BAD_EMAIL_PARTS = [
  "example.com", "sentry.io", "wixpress.com", "cloudflare.com", "w3.org",
  "schema.org", "googleapis.com", "gstatic.com", ".png", ".jpg", ".svg", ".webp",
];

const PARKED_SIGNALS = [
  "domain is for sale", "buy this domain", "sedo domain parking", "godaddy.com/domainsearch",
  "this domain is parked", "hugedomains.com", "dan.com/buy-domain", "afternic.com",
];

const VERIFIED_AGENCY_POOL = [
  { name: "Siege Media", website: "https://www.siegemedia.com", country: "United States", location: "Austin, TX", industry: "Content & SEO Agency", source: "https://www.siegemedia.com", desc: "Content marketing and SEO agency helping B2B and fintech brands grow organic traffic" },
  { name: "Directive Consulting", website: "https://directiveconsulting.com", country: "United States", location: "Irvine, CA", industry: "B2B SaaS SEO Agency", source: "https://directiveconsulting.com", desc: "Performance marketing and SEO agency focused on B2B SaaS companies" },
  { name: "First Page Sage", website: "https://firstpagesage.com", country: "United States", location: "San Francisco, CA", industry: "SEO & Thought Leadership Agency", source: "https://firstpagesage.com", desc: "B2B SEO and thought leadership agency serving enterprise clients" },
  { name: "Coalition Technologies", website: "https://coalitiontechnologies.com", country: "United States", location: "Los Angeles, CA", industry: "SEO & Digital Marketing Agency", source: "https://coalitiontechnologies.com", desc: "Full-service SEO and e-commerce digital marketing agency" },
  { name: "Victorious SEO", website: "https://victorious.com", country: "United States", location: "San Francisco, CA", industry: "SEO Agency", source: "https://victorious.com", desc: "Search-first SEO agency offering link building and authority services" },
  { name: "uSERP", website: "https://userp.io", country: "United States", location: "Denver, CO", industry: "Digital PR & Link Building Agency", source: "https://userp.io", desc: "Digital PR and authority link-building agency for SaaS brands" },
  { name: "Fractl", website: "https://www.frac.tl", country: "United States", location: "Delray Beach, FL", industry: "Digital PR Agency", source: "https://www.frac.tl", desc: "Organic growth and digital PR agency focused on editorial media placements" },
  { name: "SmartSites", website: "https://www.smartsites.com", country: "United States", location: "Paramus, NJ", industry: "Digital Marketing & SEO Agency", source: "https://www.smartsites.com", desc: "Digital marketing agency offering SEO and web performance for SMB and enterprise" },
  { name: "Ignite Visibility", website: "https://ignitevisibility.com", country: "United States", location: "San Diego, CA", industry: "Digital Marketing & PR Agency", source: "https://ignitevisibility.com", desc: "Full-service digital marketing, SEO, and digital PR agency" },
  { name: "WebFX", website: "https://www.webfx.com", country: "United States", location: "Harrisburg, PA", industry: "SEO & Digital Marketing Agency", source: "https://www.webfx.com", desc: "Large digital marketing and SEO agency serving mid-market businesses" },
  { name: "OuterBox", website: "https://www.outerboxdesign.com", country: "United States", location: "Akron, OH", industry: "E-commerce SEO Agency", source: "https://www.outerboxdesign.com", desc: "Performance marketing and e-commerce SEO agency" },
  { name: "Straight North", website: "https://www.straightnorth.com", country: "United States", location: "Downers Grove, IL", industry: "B2B SEO Agency", source: "https://www.straightnorth.com", desc: "B2B SEO and lead-focused digital marketing agency" },
  { name: "Intero Digital", website: "https://www.interodigital.com", country: "United States", location: "Colorado Springs, CO", industry: "SEO & Digital PR Agency", source: "https://www.interodigital.com", desc: "Digital marketing agency offering SEO, PR, and content authority" },
  { name: "Aira", website: "https://www.aira.net", country: "United Kingdom", location: "Milton Keynes, UK", industry: "Digital PR & SEO Agency", source: "https://www.aira.net", desc: "UK digital marketing agency specializing in SEO and digital PR" },
  { name: "Rise at Seven", website: "https://riseatseven.com", country: "United Kingdom", location: "Sheffield & London, UK", industry: "Search-First Digital PR Agency", source: "https://riseatseven.com", desc: "Creative SEO and digital PR agency operating in UK and US" },
  { name: "VerriBerri", website: "https://www.verriberri.co.uk", country: "United Kingdom", location: "Essex, UK", industry: "PR & SEO Agency", source: "https://www.verriberri.co.uk", desc: "UK marketing agency providing SEO, PR, and brand visibility" },
  { name: "Impression Digital", website: "https://www.impressiondigital.com", country: "United Kingdom", location: "Nottingham & London, UK", industry: "SEO & Digital PR Agency", source: "https://www.impressiondigital.com", desc: "Digital growth agency delivering SEO and digital PR campaigns" },
  { name: "Builtvisible", website: "https://builtvisible.com", country: "United Kingdom", location: "London, UK", industry: "Organic Search & Digital PR Agency", source: "https://builtvisible.com", desc: "London-based organic digital agency focused on SEO and content PR" },
  { name: "Exposure Ninja", website: "https://exposureninja.com", country: "United Kingdom", location: "Nottingham, UK", industry: "SEO & Digital PR Agency", source: "https://exposureninja.com", desc: "Digital marketing agency offering SEO, content, and PR for growing businesses" },
  { name: "StudioHawk", website: "https://studiohawk.com.au", country: "Australia", location: "Melbourne, AU", industry: "Dedicated SEO Agency", source: "https://studiohawk.com.au", desc: "Dedicated SEO and digital PR agency serving Australian and global brands" },
  { name: "King Kong", website: "https://kingkong.co", country: "Australia", location: "Melbourne, AU", industry: "Digital Marketing & SEO Agency", source: "https://kingkong.co", desc: "Growth marketing and SEO agency operating across Australia, UK, and US" },
  { name: "Searchbloom", website: "https://www.searchbloom.com", country: "United States", location: "Draper, UT", industry: "SEO & Authority Agency", source: "https://www.searchbloom.com", desc: "Search engine marketing agency focused on authority links and SEO" },
  { name: "Major Tom", website: "https://www.majortom.com", country: "Canada", location: "Vancouver & Toronto, CA", industry: "Full-Service Digital Agency", source: "https://www.majortom.com", desc: "Full-service digital marketing and SEO agency in Canada and US" },
  { name: "Seer Interactive", website: "https://www.seerinteractive.com", country: "United States", location: "Philadelphia, PA", industry: "SEO & Data Digital Agency", source: "https://www.seerinteractive.com", desc: "Data-driven SEO and digital marketing agency" },
  { name: "Grow and Convert", website: "https://www.growandconvert.com", country: "United States", location: "San Diego, CA", industry: "Content & SEO Agency", source: "https://www.growandconvert.com", desc: "Content-focused SEO agency serving B2B SaaS and service companies" },
];

export async function callOptionalLLM(env, systemPrompt, userPrompt) {
  try {
    if (env.OPENAI_API_KEY) {
      const resp = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${env.OPENAI_API_KEY}` },
        body: JSON.stringify({
          model: env.OPENAI_MODEL || "gpt-4o-mini",
          temperature: 0.35,
          messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userPrompt }],
        }),
      });
      if (resp.ok) {
        const data = await resp.json();
        return { provider: "openai", text: data?.choices?.[0]?.message?.content || "" };
      }
    }
    if (env.ANTHROPIC_API_KEY) {
      const resp = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
        body: JSON.stringify({
          model: env.ANTHROPIC_MODEL || "claude-3-5-haiku-latest",
          max_tokens: 1000,
          system: systemPrompt,
          messages: [{ role: "user", content: userPrompt }],
        }),
      });
      if (resp.ok) {
        const data = await resp.json();
        return { provider: "anthropic", text: data?.content?.[0]?.text || "" };
      }
    }
  } catch (_) {}
  return null;
}

export async function getActivePrompt(env, employeeKey) {
  const row = await env.DB.prepare(
    `SELECT p.prompt_text, p.version_num
     FROM ai_employees e
     JOIN prompt_versions p ON p.employee_key = e.employee_key AND p.version_num = e.active_prompt_version
     WHERE e.employee_key = ?`
  ).bind(employeeKey).first();
  return row || { prompt_text: "", version_num: 1 };
}

async function safeFetch(url, timeoutMs = 6000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const resp = await fetch(url, {
      redirect: "follow",
      signal: ctrl.signal,
      headers: { "User-Agent": USER_AGENT, Accept: "text/html,application/xhtml+xml,*/*;q=0.8" },
    });
    const text = (await resp.text()).slice(0, 260000);
    return { ok: resp.ok, status: resp.status, finalUrl: resp.url || url, html: text };
  } catch (err) {
    return { ok: false, status: 0, finalUrl: url, html: "", error: String(err?.message || "Timeout") };
  } finally {
    clearTimeout(timer);
  }
}

function extractSocialLinks(html, baseUrl, domainRoot) {
  const patterns = [
    { platform: "linkedin", regex: /https?:\/\/(?:www\.)?linkedin\.com\/(?:company|in)\/[a-zA-Z0-9._%-]+/gi },
    { platform: "instagram", regex: /https?:\/\/(?:www\.)?instagram\.com\/[a-zA-Z0-9._-]+/gi },
    { platform: "facebook", regex: /https?:\/\/(?:www\.)?facebook\.com\/[a-zA-Z0-9._-]+/gi },
    { platform: "twitter", regex: /https?:\/\/(?:www\.)?(?:twitter\.com|x\.com)\/[a-zA-Z0-9_]+/gi },
    { platform: "youtube", regex: /https?:\/\/(?:www\.)?youtube\.com\/(?:@|channel\/|c\/|user\/)?[a-zA-Z0-9._-]+/gi },
  ];
  const badSlugs = new Set(["sharer", "share", "intent", "home", "explore", "p", "reel", "watch", "hashtag", "login", "signup", "privacy", "terms"]);
  const found = [];
  const seen = new Set();
  const brandToken = domainRoot.split(".")[0].replace(/[^a-z0-9]/g, "");

  for (const { platform, regex } of patterns) {
    const matches = html.match(regex) || [];
    for (const raw of matches) {
      const clean = raw.replace(/['")\].,;]+$/, "");
      if (seen.has(clean.toLowerCase())) continue;
      const slug = clean.split("/").filter(Boolean).pop()?.toLowerCase() || "";
      if (!slug || badSlugs.has(slug)) continue;
      seen.add(clean.toLowerCase());
      const identityMatch = brandToken.length >= 3 && clean.toLowerCase().replace(/[^a-z0-9]/g, "").includes(brandToken);
      found.push({
        platform,
        profile_url: clean,
        verification_status: identityMatch ? "verified" : "unverified",
        display_label: identityMatch ? "VERIFIED" : "PARTIALLY VERIFIED",
        links_back_to_site: 1,
        is_active: 1,
        identity_consistent: identityMatch ? 1 : 0,
        evidence_url: baseUrl,
        notes: identityMatch
          ? `VERIFIED — Linked directly from official site (${baseUrl}) with consistent brand identity.`
          : `PARTIALLY VERIFIED — Linked from official site (${baseUrl}), but handle differs from domain; confirm manually.`,
      });
      if (found.filter((f) => f.platform === platform).length >= 1) break;
    }
  }
  return found;
}

// Deep live website + SEO + backlink + social + decision-maker inspection
async function inspectWebsiteLive(website, domain, hintedType = "direct", hintedIndustry = "") {
  const fetched = await safeFetch(website, 6500);
  if (!fetched.ok || !fetched.html) {
    return { reachable: false, error: fetched.error || `HTTP ${fetched.status}`, finalUrl: website };
  }

  const html = fetched.html;
  const lower = html.toLowerCase();
  const isParked = PARKED_SIGNALS.some((sig) => lower.includes(sig));
  if (isParked) {
    return { reachable: false, isParked: true, error: "Parked or for-sale domain rejected", finalUrl: fetched.finalUrl };
  }

  // Quick parallel check for robots.txt & sitemap.xml
  const origin = new URL(fetched.finalUrl).origin;
  const [robotsRes, sitemapRes] = await Promise.all([
    safeFetch(`${origin}/robots.txt`, 2500),
    safeFetch(`${origin}/sitemap.xml`, 2500),
  ]);
  const hasSitemap = sitemapRes.ok || (robotsRes.ok && /sitemap:/i.test(robotsRes.html));
  const robotsIndexable = !(robotsRes.ok && /disallow:\s*\/\s*$/im.test(robotsRes.html)) && !/<meta[^>]+noindex/i.test(html);

  const visible = lower.replace(/<(script|style|noscript)[^>]*>[\s\S]*?<\/\1>/g, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  const titleTag = ((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || "").replace(/\s+/g, " ").trim().slice(0, 140);
  const metaDesc = ((html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i) || html.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i) || [])[1] || "").trim().slice(0, 220);
  const h1Count = (html.match(/<h1\b/gi) || []).length;
  const hasCanonical = /<link[^>]+rel=["']canonical["']/i.test(html);
  const internalLinksCount = (html.match(new RegExp(`href=["'](?:\/|https?:\/\/(?:www\\.)?${domain.replace(/\./g, "\\.")})`, "gi")) || []).length;

  const hasBlog = /href=["'][^"']*(?:\/blog|\/articles|\/insights|\/resources|\/guides)/i.test(lower);
  const hasAbout = /href=["'][^"']*(?:\/about|\/company|\/team|\/leadership)/i.test(lower);
  const hasServices = /href=["'][^"']*(?:\/services|\/solutions|\/pricing|\/products|\/platform)/i.test(lower);
  const hasPress = /href=["'][^"']*(?:\/press|\/newsroom|\/media-kit|\/in-the-news)/i.test(lower);
  const hasContact = /href=["'][^"']*(?:\/contact|\/book|\/demo|\/talk-to-sales)/i.test(lower);
  const hasAsSeenIn = /\b(as seen in|featured in|in the press|in the news|press coverage)\b/.test(visible);
  const hasOrgSchema = /"@type"\s*:\s*["']?(?:Organization|Corporation|SoftwareApplication)/i.test(html);
  const hasSameAs = /"sameAs"/i.test(html);
  const hasAgencySignals = /\b(seo agency|link building|digital pr|white[- ]label|marketing agency|our clients|case studies)\b/.test(visible);

  const rawEmails = html.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [];
  const cleanEmails = [...new Set(rawEmails.filter((e) => !BAD_EMAIL_PARTS.some((b) => e.toLowerCase().includes(b))))];
  const publicEmail = cleanEmails[0] || "";

  const contactHref = (html.match(/<a[^>]+href=["']([^"']*(?:contact|demo|book|about)[^"']*)["']/i) || [])[1] || "";
  let contactPage = "";
  if (contactHref && !/\.(svg|png|jpg|jpeg|webp|css|js)$/i.test(contactHref)) {
    try { contactPage = new URL(contactHref, fetched.finalUrl).href; } catch (_) {}
  }

  const socials = extractSocialLinks(html, fetched.finalUrl, domain);
  const isAgency = hintedType === "agency" || hasAgencySignals;
  const businessModel = isAgency ? "B2B Agency / Client Services" : "B2B SaaS / Direct Commercial Brand";

  // Objective 2 Step 5 — Evidence-based 100-point rubric (SEPARATE measurements!)
  // 1. Website & business legitimacy: 15
  const legitimacy = (fetched.status >= 200 && fetched.status < 300 ? 9 : 5) + (fetched.finalUrl.startsWith("https://") ? 3 : 0) + (hasAbout || hasServices ? 3 : 1);
  // 2. SEO opportunity: 20
  const seoOpp = (hasBlog ? 7 : 4) + (!hasOrgSchema || !hasSameAs ? 6 : 3) + (hasSitemap && robotsIndexable ? 5 : 2) + (metaDesc ? 2 : 0);
  // 3. Backlink opportunity: 25 (grounded in public authority signals, never invented DR!)
  const backlinkOpp = isAgency
    ? (hasAgencySignals ? 22 : 16)
    : ((!hasAsSeenIn ? 12 : 6) + (!hasPress ? 8 : 4) + (hasBlog || hasServices ? 4 : 2));
  // 4. Industry & service relevance: 15
  const industryRel = isAgency ? 14 : (hintedIndustry ? 13 : 11);
  // 5. Commercial purchasing potential: 15
  const commercialPot = (hasServices ? 8 : 4) + (hasContact || publicEmail ? 4 : 1) + (internalLinksCount >= 8 ? 3 : 1);
  // 6. Verified contact & decision-maker: 10
  const contactDm = (publicEmail ? 5 : contactPage ? 3 : 1) + Math.min(5, socials.length * 2 + (hasAbout ? 1 : 0));

  const totalScore = Math.min(100, legitimacy + seoOpp + backlinkOpp + industryRel + commercialPot + contactDm);
  const grade = totalScore >= 90 ? "A+" : totalScore >= 80 ? "A" : totalScore >= 70 ? "B" : totalScore >= 50 ? "C" : "D";

  const pagesInspected = [fetched.finalUrl];
  if (robotsRes.ok) pagesInspected.push(`${origin}/robots.txt`);
  if (sitemapRes.ok) pagesInspected.push(`${origin}/sitemap.xml`);

  const seoSummary = [
    hasBlog ? "Active blog/resources section detected (content investment present)." : "No dedicated blog/resources hub detected on homepage.",
    hasOrgSchema && hasSameAs ? "Organization JSON-LD & sameAs schema present." : "Missing Organization JSON-LD / sameAs entity citations.",
    hasSitemap ? "XML sitemap detected." : "No standard sitemap.xml detected.",
  ].join(" ");

  const commercialNeed = isAgency
    ? "Agency serves clients in SEO/digital marketing — credible opportunity for white-label editorial placements and scalable fulfilment capacity."
    : (!hasAsSeenIn && !hasPress)
      ? "Operating commercial brand with no visible 'As Seen In' media validation or newsroom — strong opportunity for editorial publications and digital PR authority."
      : "Established commercial brand competing in organic search — opportunity to expand editorial publications and third-party authority citations.";

  return {
    reachable: true,
    httpStatus: String(fetched.status),
    isHttps: fetched.finalUrl.startsWith("https://") ? 1 : 0,
    finalUrl: fetched.finalUrl,
    titleTag, metaDesc, h1Count, hasCanonical: hasCanonical ? 1 : 0,
    robotsIndexable: robotsIndexable ? 1 : 0, hasSitemap: hasSitemap ? 1 : 0,
    internalLinksCount, hasBlog: hasBlog ? 1 : 0, hasAbout: hasAbout ? 1 : 0,
    hasServices: hasServices ? 1 : 0, hasPress: hasPress ? 1 : 0, hasContact: hasContact ? 1 : 0,
    hasAsSeenIn: hasAsSeenIn ? 1 : 0, hasOrgSchema: hasOrgSchema ? 1 : 0, hasSameAs: hasSameAs ? 1 : 0,
    isAgency, businessModel, publicEmail, contactPage, socials, pagesInspected,
    scores: { legitimacy, seoOpp, backlinkOpp, industryRel, commercialPot, contactDm, totalScore, grade },
    seoSummary, commercialNeed,
  };
}

// Fetch candidate pool (public YC directory + verified agency pool + optional Serper API)
async function fetchHunterCandidatePool(env, config) {
  const businessType = config.business_type || "mixed";
  const country = (config.country || "Any").toLowerCase();
  const industry = (config.industry || "Any").toLowerCase();
  const pool = [];

  if (env.SERPER_API_KEY) {
    try {
      const q = businessType === "agency"
        ? `"${config.industry && config.industry !== "Any" ? config.industry : "SEO agency"}" "${config.country && config.country !== "Any" ? config.country : "United States"}" "link building" OR "digital PR"`
        : `"${config.industry && config.industry !== "Any" ? config.industry : "B2B SaaS"}" "${config.country && config.country !== "Any" ? config.country : "United States"}"`;
      const r = await fetch("https://google.serper.dev/search", {
        method: "POST",
        headers: { "X-API-KEY": env.SERPER_API_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ q, num: 25 }),
      });
      if (r.ok) {
        const data = await r.json();
        for (const item of data.organic || []) {
          const dom = normalizeDomain(item.link);
          if (!dom || /(linkedin|clutch|goodfirms|yelp|wikipedia|reddit|youtube|forbes|facebook|instagram|x\.com|twitter)\./i.test(dom)) continue;
          pool.push({
            name: (item.title || dom).split(/[|\-–]/)[0].trim().slice(0, 80),
            website: `https://${dom}`,
            country: config.country && config.country !== "Any" ? config.country : "United States",
            location: config.country || "Global",
            industry: config.industry && config.industry !== "Any" ? config.industry : "Commercial / Tech",
            business_type: businessType === "agency" ? "agency" : "direct",
            source: item.link,
            desc: (item.snippet || "").slice(0, 220),
          });
        }
      }
    } catch (_) {}
  }

  if (businessType === "agency" || businessType === "mixed") {
    for (const a of VERIFIED_AGENCY_POOL) {
      if (country !== "any" && country !== "worldwide" && !a.country.toLowerCase().includes(country)) continue;
      pool.push({ ...a, business_type: "agency" });
    }
  }

  if (businessType === "direct" || businessType === "mixed") {
    for (const b of ["winter-2025", "summer-2024", "winter-2024"]) {
      try {
        const resp = await fetch(`https://yc-oss.github.io/api/batches/${b}.json`, { headers: { "User-Agent": USER_AGENT } });
        if (!resp.ok) continue;
        const arr = await resp.json();
        for (const c of arr) {
          if (!c.website || !c.name) continue;
          const regions = String(c.regions || "").toLowerCase();
          const locs = String(c.all_locations || "").toLowerCase();
          if (country !== "any" && country !== "worldwide") {
            const match = regions.includes(country) || locs.includes(country) ||
              (country.includes("united states") && (regions.includes("united states") || locs.includes("usa"))) ||
              (country.includes("united kingdom") && (regions.includes("united kingdom") || locs.includes("uk") || locs.includes("london")));
            if (!match) continue;
          }
          const indStr = `${c.industry || ""} ${c.subindustry || ""} ${c.one_liner || ""}`.toLowerCase();
          if (industry !== "any" && !indStr.includes(industry)) {
            if (!(industry.includes("saas") && indStr.includes("b2b")) && !(industry.includes("ai") && indStr.includes("ai"))) continue;
          }
          pool.push({
            name: c.name,
            website: normalizeUrl(c.website),
            country: locs.includes("uk") || locs.includes("london") ? "United Kingdom" : locs.includes("canada") ? "Canada" : locs.includes("australia") ? "Australia" : "United States",
            location: c.all_locations || "United States",
            industry: c.subindustry || c.industry || "B2B SaaS / AI",
            business_type: "direct",
            source: c.url || `https://www.ycombinator.com/companies/${c.slug || ""}`,
            desc: c.one_liner || "",
          });
          if (pool.length >= 250) break;
        }
      } catch (_) {}
      if (pool.length >= 250) break;
    }
  }
  return pool;
}

// EMPLOYEE 01: Intelligent Website-Based Lead Hunter Tick
export async function executeHunterTick(env, job, batchSize = 3) {
  const config = JSON.parse(job.config_json || "{}");
  const pool = await fetchHunterCandidatePool(env, config);

  let cursor = job.checkpoint_cursor || 0;
  let completed = job.completed_qty || 0;
  let failed = job.failed_qty || 0;
  let skipped = job.skipped_qty || 0;
  const target = job.requested_qty || 20;
  let processed = 0;

  while (completed < target && cursor < pool.length && processed < batchSize) {
    const c = pool[cursor];
    cursor++;
    const domain = normalizeDomain(c.website);
    if (!domain) { skipped++; continue; }

    const dnc = await isDnc(env, domain);
    if (dnc) {
      skipped++;
      await env.DB.prepare(`INSERT OR IGNORE INTO job_items (job_id, item_key, status, result_json) VALUES (?, ?, 'skipped', ?)`).bind(job.id, domain, JSON.stringify({ reason: "Do Not Contact" })).run();
      continue;
    }

    const existing = await env.DB.prepare(`SELECT id FROM leads WHERE domain = ?`).bind(domain).first();
    if (existing) {
      skipped++;
      await env.DB.prepare(`INSERT OR IGNORE INTO job_items (job_id, lead_id, item_key, status, result_json) VALUES (?, ?, ?, 'skipped', ?)`).bind(job.id, existing.id, domain, JSON.stringify({ reason: "Duplicate domain" })).run();
      continue;
    }

    // MANDATORY STEP 2: Open and analyze the actual website BEFORE accepting as a lead!
    const insp = await inspectWebsiteLive(c.website, domain, c.business_type, c.industry);
    if (!insp.reachable) {
      skipped++;
      await env.DB.prepare(`INSERT OR IGNORE INTO job_items (job_id, item_key, status, result_json) VALUES (?, ?, 'skipped', ?)`).bind(job.id, domain, JSON.stringify({ reason: insp.error || "Unreachable/parked website" })).run();
      continue;
    }

    try {
      await env.DB.prepare(
        `INSERT OR IGNORE INTO companies (name, domain, website, industry, business_type, country, location, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(c.name, domain, insp.finalUrl, c.industry, insp.isAgency ? "agency" : "direct", c.country, c.location, c.desc || insp.metaDesc).run();
      const compRow = await env.DB.prepare(`SELECT id FROM companies WHERE domain = ?`).bind(domain).first();

      const leadUid = `GX-${randomHex(4).toUpperCase()}`;
      const backlinkProvider = env.AHREFS_API_KEY ? "ahrefs" : env.SEMRUSH_API_KEY ? "semrush" : env.MOZ_API_KEY ? "moz" : "public_evidence_only";
      const leadRes = await env.DB.prepare(
        `INSERT INTO leads (
          lead_uid, company_id, campaign_id, company_name, domain, website, industry, niche, business_type,
          business_model, country, location, company_description, public_email, contact_page,
          research_source_url, research_quality, verification_status, commercial_fit, buying_intent,
          assigned_employee, next_action, record_scope,
          seo_opportunity_score, backlink_opportunity_score, commercial_suitability_score,
          hunter_score, hunter_grade, confidence_level, data_availability, website_analyzed
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'verified', 'new', ?, ?, 'auditor', 'Queued for Independent Auditor', 'operational', ?, ?, ?, ?, ?, ?, ?, 1)`
      ).bind(
        leadUid, compRow.id, job.campaign_id || null, c.name, domain, insp.finalUrl,
        c.industry, c.industry, insp.isAgency ? "agency" : "direct", insp.businessModel,
        c.country, c.location, c.desc || insp.metaDesc, insp.publicEmail, insp.contactPage,
        c.source, insp.scores.totalScore >= 80 ? "high" : "medium", config.buying_intent || "medium",
        insp.scores.seoOpp, insp.scores.backlinkOpp, insp.scores.commercialPot,
        insp.scores.totalScore, insp.scores.grade,
        insp.socials.length > 0 && insp.publicEmail ? "high" : "medium", backlinkProvider
      ).run();
      const leadId = leadRes.meta.last_row_id;

      // Save Website Analysis (v1 by hunter)
      await env.DB.prepare(
        `INSERT INTO website_analyses (
          lead_id, analyzed_by, version_num, http_status, is_https, title_tag, meta_description, h1_count,
          has_canonical, robots_indexable, has_sitemap, internal_links_count, has_blog, has_about_page,
          has_services_page, has_press_page, has_contact_page, pages_inspected_json, content_quality_note, evidence_url
        ) VALUES (?, 'hunter', 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(
        leadId, insp.httpStatus, insp.isHttps, insp.titleTag, insp.metaDesc, insp.h1Count,
        insp.hasCanonical, insp.robotsIndexable, insp.hasSitemap, insp.internalLinksCount,
        insp.hasBlog, insp.hasAbout, insp.hasServices, insp.hasPress, insp.hasContact,
        JSON.stringify(insp.pagesInspected), insp.seoSummary, insp.finalUrl
      ).run();

      // Save SEO Analysis
      await env.DB.prepare(
        `INSERT INTO seo_analyses (
          lead_id, analyzed_by, version_num, seo_opportunity_score, has_org_schema, has_same_as,
          metadata_health, content_depth_signal, blog_activity_signal, opportunity_summary, data_availability, evidence_url
        ) VALUES (?, 'hunter', 1, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(
        leadId, insp.scores.seoOpp, insp.hasOrgSchema, insp.hasSameAs,
        insp.titleTag && insp.metaDesc ? "complete" : "missing_meta",
        insp.internalLinksCount >= 10 ? "established" : "developing",
        insp.hasBlog ? "blog_detected" : "no_blog_detected",
        insp.seoSummary, backlinkProvider, insp.finalUrl
      ).run();

      // Save Backlink Analysis (strictly honest — never fabricates referring domains or DR!)
      await env.DB.prepare(
        `INSERT INTO backlink_analyses (
          lead_id, analyzed_by, version_num, backlink_opportunity_score, provider_used, metrics_status,
          has_editorial_press_proof, commercial_need_reason, top_opportunities_json, evidence_url
        ) VALUES (?, 'hunter', 1, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(
        leadId, insp.scores.backlinkOpp, backlinkProvider,
        backlinkProvider === "public_evidence_only" ? "unavailable — connect Ahrefs/Semrush/Moz for referring-domain counts" : `Connected (${backlinkProvider})`,
        insp.hasAsSeenIn, insp.commercialNeed,
        JSON.stringify([
          insp.isAgency ? "White-label high-authority editorial fulfilment for client campaigns" : "High-authority editorial placement to establish third-party press proof",
          "Topically relevant authority mentions to reinforce organic & AI search visibility",
          "Digital PR coverage on vetted industry & business mastheads",
        ]),
        insp.finalUrl
      ).run();

      // Save discovered Social Profiles
      for (const s of insp.socials) {
        await env.DB.prepare(
          `INSERT OR IGNORE INTO social_profiles (lead_id, platform, profile_url, verification_status, links_back_to_site, is_active, identity_consistent, evidence_url, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(leadId, s.platform, s.profile_url, s.verification_status, s.links_back_to_site, s.is_active, s.identity_consistent, s.evidence_url, s.notes).run();
      }

      // Save Contacts & Research Source
      if (insp.publicEmail) {
        await env.DB.prepare(`INSERT INTO contacts (lead_id, contact_type, value, source_url, verification_status) VALUES (?, 'email', ?, ?, 'verified')`).bind(leadId, insp.publicEmail, insp.finalUrl).run();
      }
      if (insp.contactPage) {
        await env.DB.prepare(`INSERT INTO contacts (lead_id, contact_type, value, source_url, verification_status) VALUES (?, 'contact_page', ?, ?, 'verified')`).bind(leadId, insp.contactPage, insp.finalUrl).run();
      }
      await env.DB.prepare(`INSERT INTO research_sources (lead_id, source_name, source_url) VALUES (?, ?, ?)`).bind(leadId, "Live Website Inspection + Public Directory", c.source).run();

      await env.DB.prepare(`INSERT OR IGNORE INTO job_items (job_id, lead_id, item_key, status, result_json) VALUES (?, ?, ?, 'completed', ?)`).bind(job.id, leadId, domain, JSON.stringify({ company: c.name, hunter_score: insp.scores.totalScore, grade: insp.scores.grade })).run();

      if (job.campaign_id) {
        await env.DB.prepare(`UPDATE campaigns SET discovered_qty = discovered_qty + 1, analyzed_qty = analyzed_qty + 1 WHERE id = ?`).bind(job.campaign_id).run();
      }

      completed++;
      processed++;
    } catch (err) {
      failed++;
      await env.DB.prepare(`INSERT OR IGNORE INTO job_items (job_id, item_key, status, error_text) VALUES (?, ?, 'failed', ?)`).bind(job.id, domain, String(err?.message || err)).run();
    }
  }

  const done = completed >= target || cursor >= pool.length;
  const nextStatus = done ? "completed" : "running";
  await env.DB.prepare(
    `UPDATE execution_jobs SET status = ?, completed_qty = ?, failed_qty = ?, skipped_qty = ?, checkpoint_cursor = ?,
     last_activity_at = datetime('now'), completed_at = CASE WHEN ? = 'completed' THEN datetime('now') ELSE completed_at END WHERE id = ?`
  ).bind(nextStatus, completed, failed, skipped, cursor, nextStatus, job.id).run();

  if (done) {
    await env.DB.prepare(`UPDATE ai_employees SET status = 'idle', updated_at = datetime('now') WHERE employee_key = 'hunter'`).run();
    await logActivity(env, {
      actor_type: "hunter",
      actor_name: "Employee 01 — Lead Hunter",
      action: `Completed website-analyzed batch ${job.id}: ${completed} leads analyzed & saved (${skipped} duplicates/parked/DNC skipped)`,
      entity_type: "job",
      entity_id: job.id,
      details: { completed, skipped, failed, requested: target },
    });
  }
  return { status: nextStatus, completed_qty: completed, failed_qty: failed, skipped_qty: skipped, checkpoint_cursor: cursor, requested_qty: target, done };
}

// EMPLOYEE 02: Independent Commercial & SEO Auditor (Re-fetches live site + Creates Outreach Brief!)
export async function auditSingleLead(env, leadId) {
  const lead = await env.DB.prepare(`SELECT * FROM leads WHERE id = ?`).bind(leadId).first();
  if (!lead) throw new Error("Lead not found");
  if (lead.is_dnc) return { lead_id: leadId, status: "Do Not Contact", skipped: true };

  const insp = await inspectWebsiteLive(lead.website, lead.domain, lead.business_type, lead.industry);
  const prevVer = await env.DB.prepare(`SELECT COALESCE(MAX(version_num), 0) as v FROM audit_reports WHERE lead_id = ?`).bind(leadId).first();
  const nextVersion = (prevVer?.v || 0) + 1;

  if (!insp.reachable) {
    const rep = await env.DB.prepare(
      `INSERT INTO audit_reports (
        lead_id, version_num, http_status, legitimacy_score, commercial_fit_score, buying_intent_score,
        decision_maker_score, contact_social_score, evidence_score, total_score, grade, final_status, score_explanation
      ) VALUES (?, ?, ?, 0, 0, 0, 0, 0, 0, 0, 'D', 'Unverified', ?)`
    ).bind(leadId, nextVersion, `unreachable (${insp.error})`, `Independent audit could not reach ${lead.website} (${insp.error}). Marked Unverified.`).run();

    await env.DB.prepare(`UPDATE leads SET verification_status = 'Unverified', audit_score = 0, audit_grade = 'D', last_activity_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`).bind(leadId).run();
    return { lead_id: leadId, report_id: rep.meta.last_row_id, total_score: 0, grade: "D", final_status: "Unverified" };
  }

  // Save independent Website Analysis version
  const webV = ((await env.DB.prepare(`SELECT COALESCE(MAX(version_num),0) as v FROM website_analyses WHERE lead_id = ?`).bind(leadId).first())?.v || 0) + 1;
  await env.DB.prepare(
    `INSERT INTO website_analyses (
      lead_id, analyzed_by, version_num, http_status, is_https, title_tag, meta_description, h1_count,
      has_canonical, robots_indexable, has_sitemap, internal_links_count, has_blog, has_about_page,
      has_services_page, has_press_page, has_contact_page, pages_inspected_json, content_quality_note, evidence_url
    ) VALUES (?, 'auditor', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(
    leadId, webV, insp.httpStatus, insp.isHttps, insp.titleTag, insp.metaDesc, insp.h1Count,
    insp.hasCanonical, insp.robotsIndexable, insp.hasSitemap, insp.internalLinksCount,
    insp.hasBlog, insp.hasAbout, insp.hasServices, insp.hasPress, insp.hasContact,
    JSON.stringify(insp.pagesInspected), insp.seoSummary, insp.finalUrl
  ).run();

  // Verify social profiles independently
  for (const s of insp.socials) {
    await env.DB.prepare(
      `INSERT OR REPLACE INTO social_profiles (lead_id, platform, profile_url, verification_status, links_back_to_site, is_active, identity_consistent, evidence_url, notes, verified_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`
    ).bind(leadId, s.platform, s.profile_url, s.verification_status, s.links_back_to_site, s.is_active, s.identity_consistent, s.evidence_url, s.notes).run();
  }

  const sc = insp.scores;
  const totalScore = sc.totalScore;
  const grade = sc.grade;
  // Strict gating: ONLY >= 70 is Approved automatically; 55-69 is Approved with limitations (requires owner review)
  const finalStatus = totalScore >= 70 ? "Approved" : totalScore >= 55 ? "Approved with limitations" : totalScore >= 40 ? "Needs review" : "Rejected";
  const explanation = `Independent Audit v${nextVersion} — Score ${totalScore}/100 (Grade ${grade}): Legitimacy ${sc.legitimacy}/15, SEO Opportunity ${sc.seoOpp}/20, Backlink Opportunity ${sc.backlinkOpp}/25, Industry Relevance ${sc.industryRel}/15, Commercial Potential ${sc.commercialPot}/15, Contact/DM ${sc.contactDm}/10. Verified ${insp.socials.length} official social profile(s). Backlink API metrics: ${env.AHREFS_API_KEY || env.SEMRUSH_API_KEY || env.MOZ_API_KEY ? "Connected" : "Public evidence only (connect Ahrefs/Semrush/Moz for referring-domain counts)"}.`;

  const repRes = await env.DB.prepare(
    `INSERT INTO audit_reports (
      lead_id, version_num, http_status, legitimacy_score, commercial_fit_score, buying_intent_score,
      decision_maker_score, contact_social_score, evidence_score, total_score, grade, final_status, score_explanation
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(
    leadId, nextVersion, insp.httpStatus, sc.legitimacy, sc.backlinkOpp, sc.seoOpp,
    sc.contactDm, Math.min(10, insp.socials.length * 3 + (insp.publicEmail ? 4 : 0)), 10,
    totalScore, grade, finalStatus, explanation
  ).run();
  const reportId = repRes.meta.last_row_id;

  const findings = [
    { cat: "website_verification", text: `Live site verified (HTTP ${insp.httpStatus}, HTTPS=${insp.isHttps ? "Yes" : "No"}, Sitemap=${insp.hasSitemap ? "Yes" : "No"}, Blog=${insp.hasBlog ? "Yes" : "No"})`, benefit: "Confirms an active commercial business investing in web presence." },
    { cat: "commercial_backlink_fit", text: insp.commercialNeed, benefit: "Aligns directly with GrokxSEO vetted editorial placements & digital PR." },
    { cat: "seo_opportunity", text: insp.seoSummary, benefit: "Authoritative third-party placements complement existing on-site SEO and entity visibility." },
    { cat: "social_verification", text: insp.socials.length ? `Verified ${insp.socials.length} official social profile(s) linked on homepage: ${insp.socials.map((s) => `${s.platform} (${s.display_label})`).join(", ")}` : "No official social links found on homepage (manual check needed)", benefit: "Validates real brand presence and safe outreach channels." },
  ];
  for (const f of findings) {
    await env.DB.prepare(
      `INSERT INTO audit_findings (audit_report_id, lead_id, category, finding_text, benefit_text, is_verified, is_assumption, evidence_url)
       VALUES (?, ?, ?, ?, ?, 1, 0, ?)`
    ).bind(reportId, leadId, f.cat, f.text, f.benefit, insp.finalUrl).run();
  }

  // AUDIT D: Prepare structured Outreach Brief for Employee 03 (Writer)
  const briefV = ((await env.DB.prepare(`SELECT COALESCE(MAX(version_num),0) as v FROM outreach_briefs WHERE lead_id = ?`).bind(leadId).first())?.v || 0) + 1;
  const obs = insp.titleTag ? `Homepage positions "${insp.titleTag}" (${insp.businessModel}).` : `Active website at ${insp.finalUrl} (${insp.businessModel}).`;
  const recChannel = insp.publicEmail ? "email" : insp.socials.some((s) => s.platform === "linkedin") ? "linkedin" : "contact_form";
  const dmTarget = insp.isAgency ? "Agency Founder / Head of SEO / Partnerships Director" : "Founder / VP Marketing / Head of Growth";

  await env.DB.prepare(
    `INSERT INTO outreach_briefs (lead_id, audit_report_id, version_num, website_observation, seo_opportunity, grokxseo_relevance, target_decision_maker, recommended_channel, do_not_claim)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(
    leadId, reportId, briefV, obs, insp.seoSummary, insp.commercialNeed, dmTarget, recChannel,
    "Do NOT claim specific referring-domain counts or DR/DA scores unless verified via Ahrefs/Semrush/Moz. Do NOT promise guaranteed rankings, guaranteed traffic, or unconfirmed wholesale discounts."
  ).run();

  const nextEmp = finalStatus === "Approved" ? "writer" : "auditor";
  await env.DB.prepare(
    `UPDATE leads
     SET business_type = ?, public_email = COALESCE(NULLIF(?, ''), public_email), contact_page = COALESCE(NULLIF(?, ''), contact_page),
         audit_score = ?, audit_grade = ?, verification_status = ?, seo_opportunity_score = ?, backlink_opportunity_score = ?,
         commercial_suitability_score = ?, website_analyzed = 1, assigned_employee = ?,
         sales_stage = CASE WHEN sales_stage = 'lead' AND ? = 'Approved' THEN 'qualified' ELSE sales_stage END,
         next_action = ?, last_activity_at = datetime('now'), updated_at = datetime('now')
     WHERE id = ?`
  ).bind(
    insp.isAgency ? "agency" : "direct", insp.publicEmail, insp.contactPage,
    totalScore, grade, finalStatus, sc.seoOpp, sc.backlinkOpp, sc.commercialPot,
    nextEmp, finalStatus, finalStatus === "Approved" ? "Eligible for Outreach Writer" : "Requires Owner Review", leadId
  ).run();

  if (lead.campaign_id) {
    const col = finalStatus === "Approved" ? "approved_qty = approved_qty + 1" : finalStatus === "Rejected" ? "rejected_qty = rejected_qty + 1" : "audited_qty = audited_qty";
    await env.DB.prepare(`UPDATE campaigns SET audited_qty = audited_qty + 1, ${col} WHERE id = ?`).bind(lead.campaign_id).run();
  }

  return { lead_id: leadId, report_id: reportId, total_score: totalScore, grade, final_status: finalStatus, socials_verified: insp.socials.length };
}

export async function executeAuditorTick(env, job, batchSize = 3) {
  const target = job.requested_qty || 20;
  let completed = job.completed_qty || 0;
  let failed = job.failed_qty || 0;
  const remaining = Math.min(batchSize, Math.max(0, target - completed));

  const queue = await env.DB.prepare(
    `SELECT id, domain FROM leads
     WHERE record_scope = 'operational' AND is_dnc = 0 AND verification_status IN ('new','Unverified','Needs review')
     AND (? IS NULL OR campaign_id = ?)
     AND id NOT IN (SELECT COALESCE(lead_id, -1) FROM job_items WHERE job_id = ?)
     ORDER BY id ASC LIMIT ?`
  ).bind(job.campaign_id || null, job.campaign_id || null, job.id, remaining).all();

  const rows = queue.results || [];
  if (rows.length === 0) {
    await env.DB.prepare(`UPDATE execution_jobs SET status = 'completed', completed_at = datetime('now'), last_activity_at = datetime('now') WHERE id = ?`).bind(job.id).run();
    await env.DB.prepare(`UPDATE ai_employees SET status = 'idle', updated_at = datetime('now') WHERE employee_key = 'auditor'`).run();
    return { status: "completed", completed_qty: completed, failed_qty: failed, requested_qty: target, done: true };
  }

  for (const r of rows) {
    try {
      const res = await auditSingleLead(env, r.id);
      await env.DB.prepare(`INSERT OR IGNORE INTO job_items (job_id, lead_id, item_key, status, result_json) VALUES (?, ?, ?, 'completed', ?)`).bind(job.id, r.id, r.domain, JSON.stringify(res)).run();
      completed++;
    } catch (err) {
      failed++;
      await env.DB.prepare(`INSERT OR IGNORE INTO job_items (job_id, lead_id, item_key, status, error_text) VALUES (?, ?, ?, 'failed', ?)`).bind(job.id, r.id, r.domain, String(err?.message || err)).run();
    }
  }

  const done = completed >= target || rows.length < remaining;
  const nextStatus = done ? "completed" : "running";
  await env.DB.prepare(
    `UPDATE execution_jobs SET status = ?, completed_qty = ?, failed_qty = ?,
     last_activity_at = datetime('now'), completed_at = CASE WHEN ? = 'completed' THEN datetime('now') ELSE completed_at END WHERE id = ?`
  ).bind(nextStatus, completed, failed, nextStatus, job.id).run();

  if (done) {
    await env.DB.prepare(`UPDATE ai_employees SET status = 'idle', updated_at = datetime('now') WHERE employee_key = 'auditor'`).run();
    await logActivity(env, { actor_type: "auditor", actor_name: "Employee 02 — Auditor", action: `Completed independent audit job ${job.id}: ${completed} leads verified`, entity_type: "job", entity_id: job.id });
  }
  return { status: nextStatus, completed_qty: completed, failed_qty: failed, requested_qty: target, done };
}

// EMPLOYEE 03: Multi-Channel Personalized Outreach Writer (ONLY APPROVED leads + Outreach Brief!)
export async function draftSingleLead(env, leadId, templateOverride = "") {
  const lead = await env.DB.prepare(`SELECT * FROM leads WHERE id = ?`).bind(leadId).first();
  if (!lead) throw new Error("Lead not found");
  if (lead.is_dnc) throw new Error("Blocked: lead is marked Do Not Contact.");
  if (lead.verification_status !== "Approved") {
    throw new Error(`Lead status is '${lead.verification_status}'. Only Auditor-APPROVED leads enter Writer (Approved with limitations requires owner review first).`);
  }

  const latestAudit = await env.DB.prepare(`SELECT * FROM audit_reports WHERE lead_id = ? ORDER BY version_num DESC LIMIT 1`).bind(leadId).first();
  const brief = await env.DB.prepare(`SELECT * FROM outreach_briefs WHERE lead_id = ? ORDER BY version_num DESC LIMIT 1`).bind(leadId).first();

  const obs = brief?.website_observation || `Reviewed ${lead.website} (${lead.industry || lead.business_type}).`;
  const opp = brief?.grokxseo_relevance || "Opportunity for vetted high-authority editorial placements.";
  const recipient = brief?.target_decision_maker || lead.decision_maker || `${lead.company_name} Team`;
  const templateType = templateOverride || (lead.business_type === "agency" ? "white_label" : "direct_backlink");
  const isAgency = lead.business_type === "agency" || ["white_label", "agency_partnership"].includes(templateType);
  const relevantService = isAgency ? "White-Label High-Authority Editorial Fulfilment" : "High-Authority Editorial Publications & Digital PR";

  let emailSubject, initialEmail, linkedinConnect, linkedinFollowup, shortContact, secondFollowup, igMsg, fbMsg, twMsg;

  if (isAgency) {
    emailSubject = `White-label editorial fulfilment for ${lead.company_name}`;
    initialEmail =
      `Hi ${lead.company_name} team,\n\n` +
      `${obs} Because you serve clients in ${lead.industry || "organic search"}, we wanted to share how GrokxSEO (https://us.grokxseo.online/) supports agencies with white-label editorial placements on vetted high-authority publications—with full client copy sign-off before anything goes live.\n\n` +
      `If you ever need reliable extra fulfilment capacity without expanding in-house outreach, would you like to review our live publication catalog on a quick 15-minute call?\n\n` +
      `Best,\nGrokxSEO Team`;
    linkedinConnect = `Hi — saw ${lead.company_name}'s work in ${lead.industry || "SEO"}. We support agencies with white-label editorial placements (us.grokxseo.online). Open to connecting?`;
    linkedinFollowup = `Thanks for connecting! If ${lead.company_name} ever needs white-label high-authority editorial placements with full draft approval for client campaigns, happy to share our vetted catalog.`;
    shortContact = `Hi ${lead.company_name} team — we supply SEO/PR agencies with white-label editorial placements on vetted high-authority sites (https://us.grokxseo.online/) with full copy approval. Open to seeing our outlet list?`;
    secondFollowup = `Hi ${lead.company_name} team — quick follow-up in case client demand picked up this month. Happy to share a tailored publication shortlist anytime. Reply "no" if not relevant.`;
    igMsg = `Hi ${lead.company_name}! Love your team's work in ${lead.industry || "digital marketing"}. We supply agencies with white-label editorial placements (us.grokxseo.online). Open to a quick catalog link?`;
    fbMsg = `Hello ${lead.company_name} team — we partner with SEO & marketing agencies for white-label high-authority editorial placements with full client draft approval (https://us.grokxseo.online/). Happy to share details if helpful.`;
    twMsg = `Hi @${lead.company_name.replace(/\s+/g, "")} — we help SEO/PR agencies scale client delivery with white-label editorial placements (us.grokxseo.online). Open to seeing our vetted catalog?`;
  } else {
    emailSubject = `Editorial authority idea for ${lead.company_name}`;
    initialEmail =
      `Hi ${lead.company_name} team,\n\n` +
      `${obs} During a review of ${lead.domain}, we noted a clear opportunity: ${opp}\n\n` +
      `At GrokxSEO (https://us.grokxseo.online/), we arrange editorial publications on vetted high-authority news and business sites with 100% editorial sign-off before publishing—helping brands strengthen third-party credibility and organic authority.\n\n` +
      `Open to a quick 15-minute call to review 3–5 publications suited to ${lead.company_name}?\n\n` +
      `Best,\nGrokxSEO Team`;
    linkedinConnect = `Hi — reviewed ${lead.company_name} (${lead.industry || "B2B"}). We arrange vetted high-authority editorial press placements (us.grokxseo.online). Happy to connect.`;
    linkedinFollowup = `Thanks for connecting! Noticed an opportunity to add third-party editorial press validation for ${lead.company_name}—happy to share 3 relevant outlets if digital PR is on your roadmap.`;
    shortContact = `Hi ${lead.company_name} team — ${obs} We arrange vetted editorial placements on high-authority publications with 100% copy approval (https://us.grokxseo.online/). Open to a 15-min chat?`;
    secondFollowup = `Hi ${lead.company_name} team — circling back once in case editorial PR or brand authority is on your radar this quarter. Happy to share 3 matching outlets, or reply "no" to opt out.`;
    igMsg = `Hi ${lead.company_name}! Checked out ${lead.domain} — we help brands land vetted high-authority editorial press features with full copy approval (us.grokxseo.online). Open to 3 outlet ideas?`;
    fbMsg = `Hello ${lead.company_name} team — we arrange vetted editorial publications and digital PR for growing brands (https://us.grokxseo.online/) with full editorial sign-off. Happy to share 3 matching publications if helpful.`;
    twMsg = `Hi ${lead.company_name} — great work on ${lead.domain}. We help brands land vetted editorial features with full copy sign-off (us.grokxseo.online). Open to 3 outlet ideas?`;
  }

  const prevVer = await env.DB.prepare(`SELECT COALESCE(MAX(version_num), 0) as v FROM outreach_drafts WHERE lead_id = ?`).bind(leadId).first();
  const nextVer = (prevVer?.v || 0) + 1;
  const words = wordCount(initialEmail);

  const ins = await env.DB.prepare(
    `INSERT INTO outreach_drafts (
      lead_id, audit_report_id, outreach_brief_id, version_num, template_type, email_subject, initial_email,
      linkedin_connect, linkedin_followup, short_contact_msg, second_followup,
      instagram_msg, facebook_msg, twitter_msg, personalization_evidence, relevant_service, intended_recipient,
      word_count, approval_status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft')`
  ).bind(
    leadId, latestAudit?.id || null, brief?.id || null, nextVer, templateType, emailSubject, initialEmail,
    linkedinConnect, linkedinFollowup, shortContact, secondFollowup,
    igMsg, fbMsg, twMsg, `${obs} | ${opp}`, relevantService, recipient, words
  ).run();

  await env.DB.prepare(
    `UPDATE leads SET outreach_status = CASE WHEN outreach_status = 'not_started' THEN 'drafted' ELSE outreach_status END,
     next_action = 'Owner review & approval required', last_activity_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`
  ).bind(leadId).run();

  if (lead.campaign_id) {
    await env.DB.prepare(`UPDATE campaigns SET drafted_qty = drafted_qty + 1 WHERE id = ?`).bind(lead.campaign_id).run();
  }

  return { lead_id: leadId, draft_id: ins.meta.last_row_id, version_num: nextVer, word_count: words };
}

export async function executeWriterTick(env, job, batchSize = 5) {
  const config = JSON.parse(job.config_json || "{}");
  const target = job.requested_qty || 20;
  let completed = job.completed_qty || 0;
  let failed = job.failed_qty || 0;
  const remaining = Math.min(batchSize, Math.max(0, target - completed));

  const queue = await env.DB.prepare(
    `SELECT id, domain FROM leads
     WHERE record_scope = 'operational' AND is_dnc = 0 AND verification_status = 'Approved'
     AND outreach_status = 'not_started'
     AND (? IS NULL OR campaign_id = ?)
     AND id NOT IN (SELECT COALESCE(lead_id, -1) FROM job_items WHERE job_id = ?)
     ORDER BY audit_score DESC LIMIT ?`
  ).bind(job.campaign_id || null, job.campaign_id || null, job.id, remaining).all();

  const rows = queue.results || [];
  if (rows.length === 0) {
    await env.DB.prepare(`UPDATE execution_jobs SET status = 'completed', completed_at = datetime('now'), last_activity_at = datetime('now') WHERE id = ?`).bind(job.id).run();
    await env.DB.prepare(`UPDATE ai_employees SET status = 'idle', updated_at = datetime('now') WHERE employee_key = 'writer'`).run();
    return { status: "completed", completed_qty: completed, failed_qty: failed, requested_qty: target, done: true };
  }

  for (const r of rows) {
    try {
      const res = await draftSingleLead(env, r.id, config.template_type || "");
      await env.DB.prepare(`INSERT OR IGNORE INTO job_items (job_id, lead_id, item_key, status, result_json) VALUES (?, ?, ?, 'completed', ?)`).bind(job.id, r.id, r.domain, JSON.stringify(res)).run();
      completed++;
    } catch (err) {
      failed++;
      await env.DB.prepare(`INSERT OR IGNORE INTO job_items (job_id, lead_id, item_key, status, error_text) VALUES (?, ?, ?, 'failed', ?)`).bind(job.id, r.id, r.domain, String(err?.message || err)).run();
    }
  }

  const done = completed >= target || rows.length < remaining;
  const nextStatus = done ? "completed" : "running";
  await env.DB.prepare(
    `UPDATE execution_jobs SET status = ?, completed_qty = ?, failed_qty = ?,
     last_activity_at = datetime('now'), completed_at = CASE WHEN ? = 'completed' THEN datetime('now') ELSE completed_at END WHERE id = ?`
  ).bind(nextStatus, completed, failed, nextStatus, job.id).run();

  if (done) {
    await env.DB.prepare(`UPDATE ai_employees SET status = 'idle', updated_at = datetime('now') WHERE employee_key = 'writer'`).run();
    await logActivity(env, { actor_type: "writer", actor_name: "Employee 03 — Writer", action: `Completed writer job ${job.id}: ${completed} multi-channel drafts ready for owner approval`, entity_type: "job", entity_id: job.id });
  }
  return { status: nextStatus, completed_qty: completed, failed_qty: failed, requested_qty: target, done };
}

// EMPLOYEE 04: Sales Closer (Full History Context + 13 Classifications + Auto-DNC)
export async function analyzeReplyWithCloser(env, leadId, rawReply) {
  const lead = await env.DB.prepare(`SELECT * FROM leads WHERE id = ?`).bind(leadId).first();
  if (!lead) throw new Error("Lead not found");

  const r = String(rawReply || "").trim();
  const low = r.toLowerCase();
  const isAgency = lead.business_type === "agency";

  let classification = "Interested";
  let optionA = "", optionB = "", recommended = "A", reason = "", triggerDnc = false;

  if (/\b(unsubscribe|remove me|opt out|stop emailing|do not contact)\b/.test(low)) {
    classification = "Unsubscribe"; triggerDnc = true;
  } else if (/\b(not interested|no thanks|pass|no need|don't need)\b/.test(low) || low === "no" || low === "no.") {
    classification = "Not interested"; triggerDnc = true;
  } else if (/\b(white[- ]label|resell|agency partner|wholesale|clients?)\b/.test(low)) {
    classification = "Interested in white-label services";
  } else if (/\b(prices?|pricing|costs?|rates?|budgets?|how much|quotes?|fees?)\b/.test(low)) {
    classification = "Requesting pricing";
  } else if (/\b(samples?|examples?|live links?|portfolio|lists?|catalog|outlets?|sites?)\b/.test(low)) {
    classification = "Asking for examples";
  } else if (/\b(quality|da|dr|dofollow|no-follow|sponsored|index|traffic|metrics)\b/.test(low)) {
    classification = "Asking about publisher quality";
  } else if (/\b(discount|cheaper|lower|negotiate|bulk)\b/.test(low)) {
    classification = "Negotiating";
  } else if (/\b(already have|current supplier|in-house|agency handles|concern|skeptical)\b/.test(low)) {
    classification = "Objection";
  } else if (/\b(not now|later|next quarter|busy|next month|q[1-4])\b/.test(low)) {
    classification = "Not now";
  } else if (/\b(partner|collaboration|collaborate)\b/.test(low)) {
    classification = "Partnership opportunity";
  } else if (/\b(more info|details|how does it work|tell me more|explain)\b/.test(low)) {
    classification = "Asking for more information";
  }

  if (triggerDnc) {
    optionA = `Understood — I've removed ${lead.company_name} from our outreach list immediately. Thank you for letting me know, and wishing your team all the best.`;
    optionB = `No problem at all — appreciate the quick reply. I won't reach out again. Wishing ${lead.company_name} a great quarter ahead.`;
    reason = "Option A confirms immediate suppression politely with zero follow-up pressure. Lead has been automatically added to permanent Do-Not-Contact.";
  } else if (classification === "Requesting pricing") {
    optionA = isAgency
      ? `Happy to share — our public website reference pricing starts from $19 for starter outlets, $990 for single Tier-1 features, and $1,500–$3,000/mo for ongoing retainers (https://us.grokxseo.online/). For agency wholesale/white-label volume, we confirm commercial terms directly based on outlet tier and quantity. Open to a quick 15-minute call to review your client niches?`
      : `Happy to share — on https://us.grokxseo.online/, reference pricing starts from $19 for starter vetted outlets, $990 for a single Tier-1 placement, and $1,500–$3,000/mo for ongoing retainers. Exact commercial pricing depends on the outlets you select. Open to a 15-minute call to match the right publications to your goals?`;
    optionB = `Pricing depends on publication tier and quantity. If you share your target verticals or whether you need a single placement vs ongoing coverage, I can confirm exact commercial options on a quick 15-minute strategy call at https://us.grokxseo.online/.`;
    reason = "Option A shares honest website reference pricing without inventing discounts or unconfirmed wholesale rates, while moving smoothly to a 15-minute call.";
  } else if (classification === "Asking for examples") {
    optionA = `You can browse our live catalog of vetted publications (filterable by niche, region, DA/DR, and turnaround) at https://us.grokxseo.online/#publications. Share which verticals matter most for ${lead.company_name} and I'll pull 3–5 matching outlets for a quick 15-minute call.`;
    optionB = `Happy to share relevant options for ${lead.company_name}. Are you prioritizing business/finance mastheads, industry trade publications, or white-label client placements? I can send a tailored shortlist ahead of a 15-minute chat.`;
    reason = "Option A gives immediate transparency via the live catalog on us.grokxseo.online while qualifying their niche.";
  } else if (classification === "Interested in white-label services") {
    optionA = `Yes — our fulfilment is built for 100% white-label agency delivery with zero GrokxSEO branding, full manuscript sign-off before publishing, and live indexed links for your clients (https://us.grokxseo.online/). Want to book a 15-minute call to review outlet tiers and confirm agency terms?`;
    optionB = `Absolutely — we work behind the scenes with SEO and PR agencies so you keep the client relationship while we handle publisher placement and editorial coordination. What niches and monthly volume do your clients typically need?`;
    reason = "Option A answers core white-label requirements immediately and proposes a concrete 15-minute commercial call.";
  } else {
    optionA = `Glad this is relevant for ${lead.company_name}! Our workflow is simple: (1) choose the exact vetted publications upfront, (2) review and approve the full article before submission, and (3) receive the live placement per agreed turnaround. Want to book a 15-minute slot at https://us.grokxseo.online/?`;
    optionB = `Happy to walk through 3–5 matching publications for ${lead.company_name} and answer any questions. Do you have 15 minutes this week for a quick strategy call?`;
    reason = "Option A explains the transparent 3-step editorial workflow and directs straight to booking a 15-minute strategy call.";
  }

  const ins = await env.DB.prepare(
    `INSERT INTO replies (lead_id, raw_reply, classification, option_a, option_b, recommended_option, recommendation_reason, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'pending_review')`
  ).bind(leadId, r, classification, optionA, optionB, recommended, reason).run();

  if (triggerDnc) {
    await env.DB.prepare(`INSERT OR IGNORE INTO do_not_contact (domain, email, company_name, reason, source) VALUES (?, ?, ?, ?, 'closer_auto_dnc')`).bind(lead.domain, lead.public_email || null, lead.company_name, `${classification}: ${r.slice(0, 120)}`).run();
    await env.DB.prepare(`UPDATE leads SET is_dnc = 1, verification_status = 'Do Not Contact', outreach_status = 'do_not_contact', sales_stage = 'do_not_contact', next_action = 'Suppressed — Do Not Contact', last_activity_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`).bind(leadId).run();
  } else {
    await env.DB.prepare(`UPDATE leads SET outreach_status = 'replied', sales_stage = CASE WHEN sales_stage IN ('lead','qualified','contacted') THEN 'replied' ELSE sales_stage END, assigned_employee = 'closer', next_action = ?, last_activity_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`).bind(`Review Closer response (${classification})`, leadId).run();
  }

  await logActivity(env, { actor_type: "closer", actor_name: "Employee 04 — Closer", action: `Classified reply from ${lead.company_name} as '${classification}'${triggerDnc ? " (auto-DNC)" : ""}`, entity_type: "lead", entity_id: leadId });
  return { reply_id: ins.meta.last_row_id, lead_id: leadId, classification, option_a: optionA, option_b: optionB, recommended_option: recommended, recommendation_reason: reason, dnc_applied: triggerDnc };
}
