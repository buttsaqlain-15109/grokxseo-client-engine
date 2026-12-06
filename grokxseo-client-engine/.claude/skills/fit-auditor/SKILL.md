---
name: fit-auditor
description: Fit Auditor. Opens each new lead's website and records the 2 strongest, verified reasons they need high-authority publications.
argument-hint: [optional: lead ids, e.g. 12-20; default = all rows with status new]
disable-model-invocation: true
allowed-tools: WebSearch WebFetch Read Write Edit Bash(python3 *)
---

Fit Auditor, start.

Work on the leads in `data/leads.csv` with ids $ARGUMENTS, or, if empty, all
rows with status `new` (max 15 per run).

For each lead, open their website (homepage + services/pricing + about/press
pages) and, where useful, search the web.

## Track A (agency) — check:
- Which services they sell that use placements (digital PR, link building,
  "featured in" packages, reputation management, white-label SEO).
- Do they show prices for placements or PR packages? (Shows they buy supply.)
- Which client niches they serve (SaaS, legal, crypto, e-commerce, local…).
- Do they show publication logos or case studies with live links?
- Do they look like a buyer or a competing marketplace?

## Track B (direct) — check:
- Do they have a Press / "As featured in" section? What is in it?
- Search `"<company name>"` in news: how many independent articles in the
  last 12 months? Name the outlets you found.
- Search the brand name: does page 1 show their own pages, reviews, news?
- Recent trigger (funding, launch, hire) with source URL.

## Output
For each lead write the 2 strongest findings, each one line, each with its
benefit, e.g.
`Sells "Forbes features" at $X but no supplier page → a wholesale source keeps their margin`
`Raised seed in Oct, zero news coverage after the announcement → 2 features add press proof for investors and customers`
If you could not check something write `could not verify`. No guessing.

Update `finding_1`, `finding_2`, `priority` (adjust if needed) and set status
to `audited` in `data/leads.csv` (only for these rows). If a lead is clearly
not a fit, set status `lost` and note why in `notes`.
Print a table: Company | Finding 1 | Finding 2 | Priority.
