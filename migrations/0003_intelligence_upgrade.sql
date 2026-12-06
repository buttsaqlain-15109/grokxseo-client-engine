-- Migration 0003: Intelligent Website/SEO/Backlink Analysis, Outreach Briefs,
-- End-to-End Campaign Runs, Multi-Channel Drafts & Clean Operational Scope

-- 1. Operational vs Test-Archive scope (preserves historical records while keeping operational dashboard clean)
ALTER TABLE leads ADD COLUMN record_scope TEXT NOT NULL DEFAULT 'operational';
ALTER TABLE leads ADD COLUMN niche TEXT DEFAULT '';
ALTER TABLE leads ADD COLUMN business_model TEXT DEFAULT '';
ALTER TABLE leads ADD COLUMN seo_opportunity_score INTEGER NOT NULL DEFAULT 0;
ALTER TABLE leads ADD COLUMN backlink_opportunity_score INTEGER NOT NULL DEFAULT 0;
ALTER TABLE leads ADD COLUMN commercial_suitability_score INTEGER NOT NULL DEFAULT 0;
ALTER TABLE leads ADD COLUMN hunter_score INTEGER NOT NULL DEFAULT 0;
ALTER TABLE leads ADD COLUMN hunter_grade TEXT DEFAULT '';
ALTER TABLE leads ADD COLUMN confidence_level TEXT DEFAULT 'unverified';
ALTER TABLE leads ADD COLUMN data_availability TEXT DEFAULT 'public_evidence_only';
ALTER TABLE leads ADD COLUMN website_analyzed INTEGER NOT NULL DEFAULT 0;

ALTER TABLE execution_jobs ADD COLUMN record_scope TEXT NOT NULL DEFAULT 'operational';
ALTER TABLE campaigns ADD COLUMN record_scope TEXT NOT NULL DEFAULT 'operational';
ALTER TABLE campaigns ADD COLUMN min_score INTEGER NOT NULL DEFAULT 70;
ALTER TABLE campaigns ADD COLUMN requested_qty INTEGER NOT NULL DEFAULT 20;
ALTER TABLE campaigns ADD COLUMN discovered_qty INTEGER NOT NULL DEFAULT 0;
ALTER TABLE campaigns ADD COLUMN analyzed_qty INTEGER NOT NULL DEFAULT 0;
ALTER TABLE campaigns ADD COLUMN audited_qty INTEGER NOT NULL DEFAULT 0;
ALTER TABLE campaigns ADD COLUMN approved_qty INTEGER NOT NULL DEFAULT 0;
ALTER TABLE campaigns ADD COLUMN rejected_qty INTEGER NOT NULL DEFAULT 0;
ALTER TABLE campaigns ADD COLUMN drafted_qty INTEGER NOT NULL DEFAULT 0;

-- 2. Website Analysis History (Employee 01 & Employee 02)
CREATE TABLE IF NOT EXISTS website_analyses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  analyzed_by TEXT NOT NULL DEFAULT 'hunter',
  version_num INTEGER NOT NULL DEFAULT 1,
  http_status TEXT DEFAULT 'unverified',
  is_https INTEGER NOT NULL DEFAULT 0,
  is_parked_or_broken INTEGER NOT NULL DEFAULT 0,
  title_tag TEXT DEFAULT '',
  meta_description TEXT DEFAULT '',
  h1_count INTEGER NOT NULL DEFAULT 0,
  has_canonical INTEGER NOT NULL DEFAULT 0,
  robots_indexable INTEGER NOT NULL DEFAULT 1,
  has_sitemap INTEGER NOT NULL DEFAULT 0,
  internal_links_count INTEGER NOT NULL DEFAULT 0,
  has_blog INTEGER NOT NULL DEFAULT 0,
  has_about_page INTEGER NOT NULL DEFAULT 0,
  has_services_page INTEGER NOT NULL DEFAULT 0,
  has_press_page INTEGER NOT NULL DEFAULT 0,
  has_contact_page INTEGER NOT NULL DEFAULT 0,
  pages_inspected_json TEXT DEFAULT '[]',
  content_quality_note TEXT DEFAULT '',
  evidence_url TEXT DEFAULT '',
  analyzed_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 3. Organic SEO Opportunity Analysis
CREATE TABLE IF NOT EXISTS seo_analyses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  analyzed_by TEXT NOT NULL DEFAULT 'hunter',
  version_num INTEGER NOT NULL DEFAULT 1,
  seo_opportunity_score INTEGER NOT NULL DEFAULT 0,
  has_org_schema INTEGER NOT NULL DEFAULT 0,
  has_same_as INTEGER NOT NULL DEFAULT 0,
  metadata_health TEXT DEFAULT 'unknown',
  content_depth_signal TEXT DEFAULT 'unknown',
  blog_activity_signal TEXT DEFAULT 'unknown',
  pagespeed_score INTEGER,
  opportunity_summary TEXT DEFAULT '',
  data_availability TEXT NOT NULL DEFAULT 'public_evidence_only',
  evidence_url TEXT DEFAULT '',
  analyzed_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 4. Backlink & Authority Opportunity Analysis (Strict: never fabricates metrics!)
CREATE TABLE IF NOT EXISTS backlink_analyses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  analyzed_by TEXT NOT NULL DEFAULT 'hunter',
  version_num INTEGER NOT NULL DEFAULT 1,
  backlink_opportunity_score INTEGER NOT NULL DEFAULT 0,
  referring_domains INTEGER,
  domain_authority INTEGER,
  provider_used TEXT NOT NULL DEFAULT 'public_evidence_only',
  metrics_status TEXT NOT NULL DEFAULT 'unavailable — connect Ahrefs/Semrush/Moz',
  has_editorial_press_proof INTEGER NOT NULL DEFAULT 0,
  commercial_need_reason TEXT DEFAULT '',
  top_opportunities_json TEXT DEFAULT '[]',
  evidence_url TEXT DEFAULT '',
  analyzed_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 5. Auditor Outreach Brief (Required handoff from Employee 02 -> Employee 03)
CREATE TABLE IF NOT EXISTS outreach_briefs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  audit_report_id INTEGER REFERENCES audit_reports(id) ON DELETE SET NULL,
  version_num INTEGER NOT NULL DEFAULT 1,
  website_observation TEXT NOT NULL,
  seo_opportunity TEXT NOT NULL,
  grokxseo_relevance TEXT NOT NULL,
  target_decision_maker TEXT DEFAULT 'Founder / Head of SEO',
  recommended_channel TEXT DEFAULT 'email',
  do_not_claim TEXT NOT NULL DEFAULT 'Do not claim verified referring-domain counts unless API-verified. Do not promise guaranteed rankings, guaranteed traffic, or unconfirmed wholesale discounts.',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 6. Expand outreach_drafts for all 7 channels & personalization provenance
ALTER TABLE outreach_drafts ADD COLUMN outreach_brief_id INTEGER REFERENCES outreach_briefs(id) ON DELETE SET NULL;
ALTER TABLE outreach_drafts ADD COLUMN instagram_msg TEXT DEFAULT '';
ALTER TABLE outreach_drafts ADD COLUMN facebook_msg TEXT DEFAULT '';
ALTER TABLE outreach_drafts ADD COLUMN twitter_msg TEXT DEFAULT '';
ALTER TABLE outreach_drafts ADD COLUMN personalization_evidence TEXT DEFAULT '';
ALTER TABLE outreach_drafts ADD COLUMN relevant_service TEXT DEFAULT 'High-Authority Editorial Placements';
ALTER TABLE outreach_drafts ADD COLUMN intended_recipient TEXT DEFAULT '';

-- 7. Seed SEO Data Integrations (Honest status reporting)
INSERT OR IGNORE INTO api_integrations (provider_key, label, category, is_enabled, status_note) VALUES
('ahrefs_api', 'Ahrefs Backlink & SEO API', 'seo_data', 0, 'Missing API Key — set AHREFS_API_KEY secret (backlink metrics marked unavailable until connected)'),
('semrush_api', 'Semrush Domain & Backlink API', 'seo_data', 0, 'Missing API Key — set SEMRUSH_API_KEY secret (organic traffic & backlink metrics marked unavailable)'),
('moz_api', 'Moz Links & DA API', 'seo_data', 0, 'Missing API Key — set MOZ_API_KEY secret (DA metrics marked unavailable)'),
('gsc_api', 'Google Search Console (Authorized Domains Only)', 'seo_data', 0, 'Disconnected — only for owner-authorized domains'),
('pagespeed_api', 'Google PageSpeed Insights API', 'seo_data', 1, 'Connected — measurable performance data (not a backlink substitute)');

CREATE INDEX IF NOT EXISTS idx_leads_scope ON leads(record_scope, verification_status);
CREATE INDEX IF NOT EXISTS idx_web_analysis_lead ON website_analyses(lead_id, version_num DESC);
CREATE INDEX IF NOT EXISTS idx_seo_analysis_lead ON seo_analyses(lead_id, version_num DESC);
CREATE INDEX IF NOT EXISTS idx_backlink_analysis_lead ON backlink_analyses(lead_id, version_num DESC);
CREATE INDEX IF NOT EXISTS idx_briefs_lead ON outreach_briefs(lead_id, version_num DESC);
