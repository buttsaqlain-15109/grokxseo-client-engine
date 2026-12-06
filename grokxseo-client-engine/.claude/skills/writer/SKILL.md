---
name: writer
description: Writer. Drafts one personalised cold email (and a LinkedIn note) per audited lead into outbox/ for me to review and send myself.
argument-hint: [optional: lead ids; default = all rows with status audited]
disable-model-invocation: true
allowed-tools: Read Write Edit Bash(python3 *) Bash(date *)
---

Writer, start.

Take the leads in `data/leads.csv` with ids $ARGUMENTS, or, if empty, all rows
with status `audited` (max 15 per run). Use only their `fit_reason`,
`finding_1`, `finding_2` and the business details in CLAUDE.md.

For each lead write:

**Email** (max 90 words, plain English, no images, no links except my site):
- Subject: 3–6 words, specific to them, lowercase is fine, no clickbait.
- Line 1: one true, specific thing about their business (from findings).
- Line 2: the gap or opportunity from the audit, said politely.
- Line 3: what I offer them —
  - Track A: wholesale/white-label placements on outlets like those in
    CLAUDE.md, live in 48–72h, agency pricing, they keep the client.
  - Track B: 1–2 editorial features on named outlets, live in 48–72h, from $990.
- Line 4: one low-pressure question, e.g. "Want me to send the outlet list
  with agency prices?" or "Open to a 15-minute call this week?"
- Sign-off: name, brand, website.
- Footer line: business postal address + "Reply 'no' and I won't email again."

**LinkedIn note** (max 280 characters) with the same idea.

Rules: no "Dear Sir", no fake deadlines, no guarantees of rankings, AI
citations, Wikipedia or visas, no outlet or number not listed in CLAUDE.md.
Every message must read differently. If a [bracket] in CLAUDE.md is still
empty, stop and tell me which one to fill in.

Save all drafts to `outbox/<today's date>.md` (heading per company with id,
contact, subject, email, LinkedIn note). In `data/leads.csv` set
`message_file` to that path and status to `drafted`.
Finally show me a short table: Company | Contact | Subject.
