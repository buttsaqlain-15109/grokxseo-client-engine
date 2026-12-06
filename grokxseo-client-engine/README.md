# GrokxSEO Client Engine — step-by-step (Claude Code)

The "4 AI employees" plan, rebuilt for Claude Code and for selling
high-authority publications. Each employee is a skill you run with a slash
command. Claude finds, checks and drafts; you read and send everything yourself.

| Original guide (Claude.ai Project) | This kit (Claude Code)              |
|------------------------------------|-------------------------------------|
| Project instructions               | `CLAUDE.md` (loaded automatically)  |
| "Lead Hunter, start" prompt        | `/lead-hunter`                      |
| Auditor (website problems)         | `/fit-auditor` (why they need placements) |
| Writer (Hinglish WhatsApp, 60 words) | `/writer` (English email + LinkedIn note) |
| Closer                             | `/closer`                           |
| Google Sheet                       | `data/leads.csv` (open in Google Sheets/Excel) |
| —                                  | `/site-check` (step 0), `/daily-report` |

## Step 0 — Install and open (once)

1. Install Claude Code (needs a paid Claude plan or API key):
   `npm install -g @anthropic-ai/claude-code` (or the installer from code.claude.com).
2. Unzip this folder somewhere, e.g. `Documents/grokxseo-client-engine`.
3. Open a terminal in that folder and run `claude`.
   Claude Code must be started *inside* this folder, or it won't see
   `CLAUDE.md` and the skills.
4. Type `/` — you should see `lead-hunter`, `fit-auditor`, `writer`,
   `closer`, `site-check`, `daily-report`. If not, you're in the wrong folder.
5. Test web access: ask `search the web for "digital PR agency London" and show 3 results`.
   If web search is unavailable on your setup, the hunter can't work — fix that first.

## Step 1 — Fill in CLAUDE.md (10 minutes, most important)

Open `CLAUDE.md` and replace every `[bracket]`: brand name, real outlet count,
which outlets are do-follow, wholesale price, refund wording, 2–5 live sample
URLs, your email, WhatsApp and postal address. The Writer refuses to run while
brackets are empty — that is deliberate.

## Step 2 — Fix your own site first

```
/site-check
```
Agencies will open your site before replying. Fix the top items in
`outbox/site-check.md`, then run it again. Known issues today (Dec 2026):
three different brand names on one page (SMagency, Alwayzz Agency, Digital
PRs) and none is GrokxSEO; "Partnered with Airbnb, Shopify, Stripe…" logos;
"guaranteed" visa, Wikipedia and AI-citation claims; SLA terms not visible.
Each of these makes a careful agency owner close the tab.

## Step 3 — Daily loop (about 30–45 minutes)

```
/lead-hunter agency "United States" "SaaS" 15
/fit-auditor
/writer
```
Then open `outbox/<today>.md`, edit, and send 10–15 emails by hand from your
business email. After sending, tell Claude:
`mark ids 1-12 as sent today in data/leads.csv`

Other examples:
```
/lead-hunter agency "United Kingdom" any 15
/lead-hunter agency "UAE" "real estate" 10
/lead-hunter direct "United States" "AI startups" 15
```
Tip: one region + one niche per run. Messages get much more specific.

## Step 4 — When someone replies

```
/closer 7 Thanks, what are your agency rates for Yahoo Finance and Benzinga?
```
Pick one of the two options, edit, send.

## Step 5 — Each morning

```
/daily-report
```
Shows the pipeline, replies waiting, and drafts follow-ups (max 2 per lead,
4+ days apart).

## Rules that keep you safe

- 10–15 hand-sent emails a day per inbox. No bulk tools, no auto-send.
  Use a domain email with SPF/DKIM/DMARC set, not Gmail.
- Only public business contacts. Every email has your real name, postal
  address and a "reply no" opt-out (CAN-SPAM / UK & EU rules).
- "No" means no: the Closer adds them to `data/suppression.csv` and the
  hunter skips them forever.
- Never promise rankings, AI citations, Wikipedia or visas. Sell the
  placement, show real live samples.
- Check every fact before you send. Claude can be wrong.

## Common errors

| Problem | Fix |
|---|---|
| `/lead-hunter` not in the `/` menu | Start `claude` from this folder; check `.claude/skills/lead-hunter/SKILL.md` exists |
| Claude asks permission for every search | `.claude/settings.json` was not copied — the folder starts with a dot, so it may be hidden |
| CSV looks broken in Sheets | Import with File → Import → comma separator; ask Claude to "validate data/leads.csv with python csv" |
| Same company appears twice | Ask "dedupe data/leads.csv by website, keep the oldest row" |
| Writer stops | A `[bracket]` in CLAUDE.md is still empty |
