---
name: site-check
description: Pre-flight credibility check of my own website before any outreach. Run once, and again after fixing the site.
disable-model-invocation: true
allowed-tools: WebFetch WebSearch Read Write
---

Act as a skeptical agency owner who just received my cold email and opened
https://us.grokxseo.online/ to decide whether to trust me.

1. Open the homepage and every page linked from the top menu and footer
   (Plans, FAQs, SLA terms, Editorial Integrity Policy, White-Label Terms,
   Privacy, Terms). Note which links are broken or empty.
2. Check consistency: is one brand name used everywhere (title tag, header,
   body, footer, copyright)? Does it match the brand in CLAUDE.md?
3. List every claim a buyer could not verify: client/partner logos, outlet
   counts, testimonials, "guaranteed" outcomes (rankings, AI citations,
   Wikipedia, visas, blue ticks), office addresses.
4. Check what an agency needs before buying wholesale: sample live
   placements, outlet list with prices, turnaround, refund terms, white-label
   terms, a clear contact email.
5. Search the web for the brand name + "review" and + "scam" and report what
   shows up (or that nothing shows up).

Output a table: Issue | Where (URL) | Why it hurts sales | Exact fix.
Order by impact. Save it to `outbox/site-check.md`. Do not change any website.
