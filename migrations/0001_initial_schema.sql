-- GrokXSeo AI Client Acquisition & Sales Operating System
-- Migration 0001: Complete Relational CRM, 4 AI Employees, Job Engine, Audits, Outreach, Sales & Security

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'owner' CHECK (role IN ('owner','operator','viewer')),
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_login_at TEXT
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS companies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  domain TEXT NOT NULL UNIQUE,
  website TEXT NOT NULL,
  industry TEXT DEFAULT '',
  business_type TEXT NOT NULL DEFAULT 'direct' CHECK (business_type IN ('agency','direct')),
  country TEXT DEFAULT 'United States',
  location TEXT DEFAULT '',
  company_size TEXT DEFAULT 'unknown',
  description TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS campaigns (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  target_type TEXT NOT NULL DEFAULT 'mixed' CHECK (target_type IN ('agency','direct','mixed')),
  country TEXT DEFAULT 'United States',
  industry TEXT DEFAULT 'Any',
  daily_limit INTEGER NOT NULL DEFAULT 15,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','paused','completed','archived')),
  notes TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS leads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lead_uid TEXT NOT NULL UNIQUE,
  company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  campaign_id INTEGER REFERENCES campaigns(id) ON DELETE SET NULL,
  company_name TEXT NOT NULL,
  domain TEXT NOT NULL UNIQUE,
  website TEXT NOT NULL,
  industry TEXT DEFAULT '',
  business_type TEXT NOT NULL DEFAULT 'direct' CHECK (business_type IN ('agency','direct')),
  country TEXT DEFAULT 'United States',
  location TEXT DEFAULT '',
  company_description TEXT DEFAULT '',
  decision_maker TEXT DEFAULT '',
  designation TEXT DEFAULT '',
  public_email TEXT DEFAULT '',
  contact_page TEXT DEFAULT '',
  research_source_url TEXT DEFAULT '',
  research_date TEXT NOT NULL DEFAULT (date('now')),
  research_quality TEXT DEFAULT 'verified',
  audit_score INTEGER DEFAULT 0,
  audit_grade TEXT DEFAULT '',
  verification_status TEXT NOT NULL DEFAULT 'new' CHECK (
    verification_status IN ('new','Approved','Approved with limitations','Needs review','Rejected','Duplicate','Unverified','Do Not Contact')
  ),
  commercial_fit TEXT DEFAULT 'unassessed',
  buying_intent TEXT DEFAULT 'medium',
  assigned_employee TEXT DEFAULT 'auditor',
  outreach_status TEXT NOT NULL DEFAULT 'not_started' CHECK (
    outreach_status IN ('not_started','drafted','approved','sent','replied','do_not_contact')
  ),
  sales_stage TEXT NOT NULL DEFAULT 'lead' CHECK (
    sales_stage IN ('lead','qualified','contacted','replied','meeting_booked','proposal','won','lost','do_not_contact')
  ),
  is_dnc INTEGER NOT NULL DEFAULT 0,
  last_activity_at TEXT NOT NULL DEFAULT (datetime('now')),
  next_action TEXT DEFAULT 'Run Commercial Auditor',
  notes TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS contacts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  contact_type TEXT NOT NULL CHECK (contact_type IN ('email','contact_page','phone','whatsapp','form')),
  value TEXT NOT NULL,
  source_url TEXT DEFAULT '',
  verification_status TEXT NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('verified','unverified','invalid')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS decision_makers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  designation TEXT DEFAULT '',
  profile_url TEXT DEFAULT '',
  public_email TEXT DEFAULT '',
  verification_status TEXT NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('verified','unverified')),
  source_url TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS social_profiles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  platform TEXT NOT NULL CHECK (platform IN ('linkedin','instagram','facebook','twitter','youtube','other')),
  profile_url TEXT NOT NULL,
  verification_status TEXT NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('verified','unverified','mismatch','unreachable')),
  links_back_to_site INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 0,
  identity_consistent INTEGER NOT NULL DEFAULT 0,
  evidence_url TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  verified_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(lead_id, platform, profile_url)
);

CREATE TABLE IF NOT EXISTS research_sources (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  source_name TEXT NOT NULL,
  source_url TEXT NOT NULL,
  researched_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS audit_reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  version_num INTEGER NOT NULL DEFAULT 1,
  http_status TEXT DEFAULT 'unverified',
  legitimacy_score INTEGER NOT NULL DEFAULT 0,
  commercial_fit_score INTEGER NOT NULL DEFAULT 0,
  buying_intent_score INTEGER NOT NULL DEFAULT 0,
  decision_maker_score INTEGER NOT NULL DEFAULT 0,
  contact_social_score INTEGER NOT NULL DEFAULT 0,
  evidence_score INTEGER NOT NULL DEFAULT 0,
  total_score INTEGER NOT NULL DEFAULT 0,
  grade TEXT NOT NULL DEFAULT 'D',
  final_status TEXT NOT NULL DEFAULT 'Unverified',
  score_explanation TEXT NOT NULL DEFAULT '',
  audited_by TEXT NOT NULL DEFAULT 'auditor',
  audited_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS audit_findings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  audit_report_id INTEGER NOT NULL REFERENCES audit_reports(id) ON DELETE CASCADE,
  lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  finding_text TEXT NOT NULL,
  benefit_text TEXT DEFAULT '',
  is_verified INTEGER NOT NULL DEFAULT 0,
  is_assumption INTEGER NOT NULL DEFAULT 0,
  evidence_url TEXT DEFAULT '',
  verified_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ai_employees (
  employee_key TEXT PRIMARY KEY CHECK (employee_key IN ('hunter','auditor','writer','closer')),
  display_name TEXT NOT NULL,
  role_title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'idle' CHECK (status IN ('idle','running','paused','stopped')),
  active_prompt_version INTEGER NOT NULL DEFAULT 1,
  settings_json TEXT NOT NULL DEFAULT '{}',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS prompt_versions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  employee_key TEXT NOT NULL REFERENCES ai_employees(employee_key) ON DELETE CASCADE,
  version_num INTEGER NOT NULL,
  prompt_text TEXT NOT NULL,
  change_note TEXT DEFAULT '',
  created_by TEXT DEFAULT 'system',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(employee_key, version_num)
);

CREATE TABLE IF NOT EXISTS execution_jobs (
  id TEXT PRIMARY KEY,
  employee_key TEXT NOT NULL REFERENCES ai_employees(employee_key),
  campaign_id INTEGER REFERENCES campaigns(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (
    status IN ('queued','running','paused','completed','stopped','cancelled','failed')
  ),
  requested_qty INTEGER NOT NULL DEFAULT 20,
  completed_qty INTEGER NOT NULL DEFAULT 0,
  failed_qty INTEGER NOT NULL DEFAULT 0,
  skipped_qty INTEGER NOT NULL DEFAULT 0,
  checkpoint_cursor INTEGER NOT NULL DEFAULT 0,
  config_json TEXT NOT NULL DEFAULT '{}',
  error_message TEXT DEFAULT '',
  started_at TEXT NOT NULL DEFAULT (datetime('now')),
  paused_at TEXT,
  completed_at TEXT,
  last_activity_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS job_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  job_id TEXT NOT NULL REFERENCES execution_jobs(id) ON DELETE CASCADE,
  lead_id INTEGER REFERENCES leads(id) ON DELETE SET NULL,
  item_key TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','completed','failed','skipped')),
  result_json TEXT DEFAULT '{}',
  error_text TEXT DEFAULT '',
  attempts INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(job_id, item_key)
);

CREATE TABLE IF NOT EXISTS tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  employee_key TEXT NOT NULL REFERENCES ai_employees(employee_key),
  lead_id INTEGER REFERENCES leads(id) ON DELETE CASCADE,
  job_id TEXT REFERENCES execution_jobs(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','in_progress','done','failed','cancelled')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS outreach_drafts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  audit_report_id INTEGER REFERENCES audit_reports(id) ON DELETE SET NULL,
  version_num INTEGER NOT NULL DEFAULT 1,
  template_type TEXT NOT NULL DEFAULT 'direct_client',
  email_subject TEXT NOT NULL DEFAULT '',
  initial_email TEXT NOT NULL DEFAULT '',
  linkedin_connect TEXT NOT NULL DEFAULT '',
  linkedin_followup TEXT NOT NULL DEFAULT '',
  short_contact_msg TEXT NOT NULL DEFAULT '',
  second_followup TEXT NOT NULL DEFAULT '',
  word_count INTEGER NOT NULL DEFAULT 0,
  approval_status TEXT NOT NULL DEFAULT 'draft' CHECK (approval_status IN ('draft','approved','rejected')),
  approved_by TEXT DEFAULT '',
  approved_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sent_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  draft_id INTEGER REFERENCES outreach_drafts(id) ON DELETE SET NULL,
  campaign_id INTEGER REFERENCES campaigns(id) ON DELETE SET NULL,
  channel TEXT NOT NULL DEFAULT 'email' CHECK (channel IN ('email','linkedin','contact_form','whatsapp','other')),
  recipient TEXT NOT NULL,
  subject TEXT DEFAULT '',
  body TEXT NOT NULL,
  sent_by TEXT NOT NULL DEFAULT 'owner',
  sent_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS replies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  sent_message_id INTEGER REFERENCES sent_messages(id) ON DELETE SET NULL,
  raw_reply TEXT NOT NULL,
  classification TEXT NOT NULL,
  option_a TEXT NOT NULL,
  option_b TEXT NOT NULL,
  recommended_option TEXT NOT NULL DEFAULT 'A',
  recommendation_reason TEXT NOT NULL DEFAULT '',
  selected_response TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending_review' CHECK (status IN ('pending_review','approved','sent','closed')),
  received_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sales_opportunities (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  stage TEXT NOT NULL DEFAULT 'qualified' CHECK (
    stage IN ('qualified','discovery','meeting_booked','proposal','negotiation','won','lost')
  ),
  estimated_value_usd REAL NOT NULL DEFAULT 990,
  placement_count INTEGER NOT NULL DEFAULT 1,
  meeting_at TEXT DEFAULT '',
  next_action TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  opportunity_id INTEGER REFERENCES sales_opportunities(id) ON DELETE SET NULL,
  lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  order_ref TEXT NOT NULL UNIQUE,
  service_type TEXT NOT NULL,
  amount_usd REAL NOT NULL,
  status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed','in_production','published','refunded','cancelled')),
  closed_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS do_not_contact (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  domain TEXT UNIQUE,
  email TEXT,
  company_name TEXT DEFAULT '',
  reason TEXT NOT NULL DEFAULT 'Requested no contact',
  source TEXT NOT NULL DEFAULT 'manual',
  added_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS activity_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_type TEXT NOT NULL DEFAULT 'system' CHECK (actor_type IN ('user','hunter','auditor','writer','closer','system')),
  actor_name TEXT NOT NULL DEFAULT 'System',
  action TEXT NOT NULL,
  entity_type TEXT DEFAULT '',
  entity_id TEXT DEFAULT '',
  details_json TEXT DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS system_settings (
  key TEXT PRIMARY KEY,
  value_json TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS api_integrations (
  provider_key TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  category TEXT NOT NULL,
  is_enabled INTEGER NOT NULL DEFAULT 0,
  config_json TEXT NOT NULL DEFAULT '{}',
  status_note TEXT DEFAULT 'Not configured',
  last_checked_at TEXT
);

-- Indexes for fast CRM filtering, analytics, and deduplication
CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(verification_status, outreach_status, sales_stage);
CREATE INDEX IF NOT EXISTS idx_leads_type_country ON leads(business_type, country);
CREATE INDEX IF NOT EXISTS idx_leads_score ON leads(audit_score DESC);
CREATE INDEX IF NOT EXISTS idx_leads_dnc ON leads(is_dnc);
CREATE INDEX IF NOT EXISTS idx_social_lead ON social_profiles(lead_id, platform);
CREATE INDEX IF NOT EXISTS idx_audit_lead ON audit_reports(lead_id, version_num DESC);
CREATE INDEX IF NOT EXISTS idx_drafts_lead ON outreach_drafts(lead_id, version_num DESC);
CREATE INDEX IF NOT EXISTS idx_sent_date ON sent_messages(sent_at);
CREATE INDEX IF NOT EXISTS idx_jobs_emp_status ON execution_jobs(employee_key, status);
CREATE INDEX IF NOT EXISTS idx_activity_created ON activity_logs(created_at DESC);
