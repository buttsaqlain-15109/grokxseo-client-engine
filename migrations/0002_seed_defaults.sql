-- Migration 0002: Seed 4 AI Employees, Versioned Prompts (v1), Default Campaign, Settings & Integrations

INSERT OR IGNORE INTO ai_employees (employee_key, display_name, role_title, status, active_prompt_version, settings_json) VALUES
('hunter', 'Employee 01 — Global Lead Hunter', 'Prospect Research & Discovery', 'idle', 1, '{"default_batch":20,"max_batch":100,"skip_duplicates":true,"respect_dnc":true}'),
('auditor', 'Employee 02 — Commercial Auditor', 'Verification, Social Audit & 100-Pt Scoring', 'idle', 1, '{"approval_threshold":70,"verify_socials":true,"verify_http":true}'),
('writer', 'Employee 03 — Outreach Writer', 'Personalized Multi-Channel Commercial Copy', 'idle', 1, '{"min_words":60,"max_words":100,"require_approval":true,"only_approved_leads":true}'),
('closer', 'Employee 04 — Sales Closer', 'Reply Classification, Objection Handling & Closing', 'idle', 1, '{"goal":"15-minute strategy call","auto_dnc_on_negative":true,"never_auto_send":true}');

INSERT OR IGNORE INTO prompt_versions (employee_key, version_num, prompt_text, change_note, created_by) VALUES
('hunter', 1, 'You are Employee 01 (Global Lead Hunter) for GrokxSEO (https://us.grokxseo.online/). Find real, operating SEO/digital marketing/PR agencies (wholesale/white-label buyers) and B2B SaaS/AI/tech companies (direct buyers) worldwide with verifiable websites, public contacts, and genuine commercial signals for high-authority editorial placements and digital PR. Never fabricate businesses, emails, or social profiles. Skip duplicates and Do-Not-Contact domains.', 'Initial v1 system prompt aligned with GrokxSEO commercial ICP', 'system'),
('auditor', 1, 'You are Employee 02 (Commercial Auditor) for GrokxSEO (https://us.grokxseo.online/). Verify each lead live: confirm website legitimacy, identify real commercial opportunities (white-label fulfilment for agencies, editorial authority/PR for direct brands), verify publicly available decision-makers and official social profiles (LinkedIn, Instagram, Facebook, X/Twitter, YouTube), and score out of 100 (Legitimacy 20, Commercial Fit 25, Buying Intent 20, Decision-Maker 15, Contact & Social 10, Evidence 10). Separate verified facts from assumptions. Never manufacture website problems.', 'Initial v1 system prompt with mandatory social verification and 100-point rubric', 'system'),
('writer', 1, 'You are Employee 03 (Outreach Writer) for GrokxSEO (https://us.grokxseo.online/). Write personalized commercial outreach ONLY for Auditor-approved leads using verified audit findings. Keep initial emails concise (60-100 words), natural English, zero fake urgency, zero guaranteed rankings or invented prices. Generate Email Subject, Initial Email, LinkedIn Connect, LinkedIn Follow-up, Short Contact Message, and Optional 2nd Follow-up. Save as draft until manually approved.', 'Initial v1 system prompt for multi-channel personalized commercial outreach', 'system'),
('closer', 1, 'You are Employee 04 (Sales Closer) for GrokxSEO (https://us.grokxseo.online/). Analyze real prospect replies using full lead, audit, and outreach context. Classify replies accurately and generate Option A (commercial, concise) and Option B (consultative, relationship-oriented) plus recommendation. Never invent discounts, guarantees, or unverified pricing. Move qualified leads to a 15-minute strategy call. Immediately apply Do-Not-Contact when a prospect declines or unsubscribes.', 'Initial v1 system prompt for reply classification, objection handling, and DNC enforcement', 'system');

INSERT OR IGNORE INTO campaigns (id, name, target_type, country, industry, daily_limit, status, notes) VALUES
(1, 'US B2B SaaS & AI Startups — Batch 1', 'direct', 'United States', 'B2B SaaS & AI', 15, 'active', 'Live-verified US seed/early-stage B2B SaaS & AI companies'),
(2, 'US & UK SEO / Digital PR Agencies — White-Label', 'agency', 'United States', 'SEO & Digital Marketing Agencies', 15, 'active', 'Agencies buying white-label high-authority placements for clients');

INSERT OR IGNORE INTO system_settings (key, value_json) VALUES
('daily_manual_send_limit', '{"limit":15,"recommended_min":10,"recommended_max":15}'),
('working_hours', '{"enabled":true,"start_hour":9,"end_hour":18,"timezone":"America/New_York"}'),
('business_profile', '{"brand":"GrokxSEO","website":"https://us.grokxseo.online/","whatsapp":"+44 7311 127725","reference_pricing":"Website reference: starter outlets from $19, Single Tier-1 placement from $990, Rankings Retainer $1,500/mo, Logos Retainer $3,000/mo. Confirm commercial/wholesale terms before quoting."}'),
('safety_controls', '{"human_in_the_loop":true,"allow_auto_send":false,"enforce_dnc":true,"require_draft_approval":true}');

INSERT OR IGNORE INTO api_integrations (provider_key, label, category, is_enabled, status_note) VALUES
('cloudflare_d1', 'Cloudflare D1 Relational Database', 'database', 1, 'Connected via DB binding'),
('yc_directory', 'Public Startup Directory (YC Open Data)', 'research', 1, 'Active — public JSON source'),
('live_http_auditor', 'Live Website & Social HTTP Verifier', 'audit', 1, 'Active — server-side Cloudflare Worker fetch'),
('serper_search', 'Serper.dev Google Search API', 'research', 0, 'Not configured — set SERPER_API_KEY secret for live Google SERP discovery (manual/directory fallback active)'),
('openai_llm', 'OpenAI API (GPT-4o / 4o-mini)', 'ai', 0, 'Not configured — set OPENAI_API_KEY secret to enable LLM generation (deterministic engine active)'),
('anthropic_llm', 'Anthropic Claude API', 'ai', 0, 'Not configured — set ANTHROPIC_API_KEY secret to enable Claude generation'),
('gemini_llm', 'Google Gemini API', 'ai', 0, 'Not configured — set GEMINI_API_KEY secret to enable Gemini generation'),
('resend_email', 'Authorized Email Provider (Resend)', 'email', 0, 'Not configured — manual sending active (human-in-the-loop)');
