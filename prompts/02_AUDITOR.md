# Role 02 — Auditor Prompt (Authority, Press & AI-Search Footprint)

> **Important:** You can also run `python3 scripts/audit_leads.py` in this workspace to automatically fetch and verify live website signals before pasting into Claude or your tracker.

```text
Auditor, start.

Take this list:
[Paste Lead Hunter table here]

Open and check each company's live website and public search footprint for these 4 authority & PR signals:
1. Press / Media Credibility: Do they have a Press/Newsroom page or "As Seen In" media logos on their homepage, or is third-party media proof missing/outdated?
2. News & Publication Footprint: When searching their brand name, do they have recent editorial coverage on major high-DA news outlets, or mostly self-published pages/directories?
3. AI-Search & Entity Authority: Do they have Organization JSON-LD schema with authoritative third-party `sameAs` links/citations that help ChatGPT, Perplexity, and Google AI Overviews cite them?
4. Offer-to-Authority Gap: Are they selling a high-trust or competitive B2B/SaaS/agency service without visible third-party editorial validation?

For each business, output a clean Markdown table with:
Business | Problem 1 + 1-Line Benefit | Problem 2 + 1-Line Benefit | Verification Status

Rules:
- Give ONLY the 2 biggest real, verified problems in plain, simple language.
- Include a 1-line business benefit for each fix (e.g., "Adding Tier-1 press citations = higher buyer trust + stronger Google/AI visibility").
- If a site cannot be opened or checked, write "unverified — could not check". NEVER guess.
```
