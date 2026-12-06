---
name: lead-hunter
description: Lead Hunter. Finds agencies (track A) or brands (track B) that are likely to buy high-authority publications, and appends them to data/leads.csv.
argument-hint: [agency|direct] [country or region] [niche or "any"] [count]
disable-model-invocation: true
allowed-tools: WebSearch WebFetch Read Write Edit Bash(python3 *)
---

Lead Hunter, start.

Inputs: track = $0, region = $1, niche = $2, count = $3 (default 15 if empty;
never more than 20 per run).

First read `data/leads.csv` and `data/suppression.csv` so you skip known domains.

## If track = agency
Use web search to find SEO, link-building, digital PR or marketing agencies in
the region that serve clients. Useful searches (vary them):
- "digital PR agency" $1 / "link building agency" $1 / "SEO agency" $1 $2
- agencies with service pages for "digital PR", "press release distribution",
  "Forbes / Yahoo Finance placements", "authority link building", "white label SEO"
- agency lists on Clutch, GoodFirms, DesignRush, Sortlist for $1
Good signs (need at least one, confirmed on their own site):
- they sell digital PR, authority links or "featured in" packages to clients
- they offer white-label SEO / fulfil for other agencies
- they list publication placements but you see no in-house media team
- 2–50 staff (small enough to want a supplier)
Mark as `reseller` (priority low) if the site is mainly a guest-post or
link marketplace selling to the public.

## If track = direct
Find companies in the region and niche that recently raised money or launched,
and have weak press presence. Useful searches:
- "raises" seed OR "Series A" $2 $1 (last 90 days)
- product launch news, Product Hunt launches, startup funding round-ups
Good signs: funding or launch in the last 90 days; no "Press" / "As featured
in" section; little or no coverage in top outlets.

## For every lead
Open the company's own website to confirm it exists and to find the public
contact (contact page email, general inbox, contact form URL, or official
LinkedIn company page). If there is no public contact, write `form: <url>` or
`none` — do not guess emails.

Append to `data/leads.csv` with: id (next number), track, company, website
(root domain), country, contact_public, contact_source (URL), fit_reason
(one line, specific), priority (high/medium/low), status = `new`.
Leave the other columns empty.

Then print the new rows as a table: Company | Website | Contact | Why a good
lead | Priority | Source. Say how many you skipped as duplicates.
