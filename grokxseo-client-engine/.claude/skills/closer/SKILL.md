---
name: closer
description: Closer. Given a lead's reply, drafts 2 response options aimed at booking a 15-minute call or a first paid order, and updates the tracker.
argument-hint: [lead id] [paste their reply]
disable-model-invocation: true
allowed-tools: Read Write Edit Bash(python3 *)
---

Closer, start.

Lead id: $0. Their reply (everything after the id): $ARGUMENTS

Look up this lead in `data/leads.csv` and the message I sent (from
`message_file`). Use the business details in CLAUDE.md.

1. Classify the reply: interested / question / price request / sample request /
   not now / no / unsubscribe / out-of-office.
2. Give me 2 short, polite reply options (max 80 words each) and say which one
   is better and why, in one sentence.
   - Goal for agencies: send the outlet list with agency prices, then a first
     test order of 1–2 placements, then a monthly volume.
   - Goal for brands: a 15-minute call or a first single placement.
   - Price asked: give the real range from CLAUDE.md and offer to confirm the
     exact outlet mix on a call.
   - Proof asked: offer the sample live placement URLs from CLAUDE.md only.
   - Objection about link value or "sponsored" labels: be honest about which
     outlets mark content as sponsored and which links are no-follow.
3. If they say no or unsubscribe: one polite thank-you line, set status
   `do_not_contact`, add their domain to `data/suppression.csv`, and do not
   suggest any follow-up.
4. Out-of-office: suggest a date to follow up after their return.

Update the lead row: `reply` (one-line summary), `status`
(`replied` / `call_booked` / `lost` / `do_not_contact`), `next_step`.
