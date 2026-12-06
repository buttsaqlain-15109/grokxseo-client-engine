---
name: daily-report
description: Pipeline summary from data/leads.csv plus a list of follow-ups due today.
disable-model-invocation: true
allowed-tools: Read Bash(python3 *) Bash(date *)
---

Read `data/leads.csv` and report:
1. Count of leads per status, split by track.
2. Follow-ups due: status `sent`, no reply, sent 4 or more days ago, and only
   one earlier follow-up at most. Draft one short follow-up (max 50 words,
   new angle, no guilt-tripping) for each. Never more than 2 follow-ups per lead.
3. Replies waiting for a Closer run.
4. Reply rate and call rate so far (only from real numbers in the file).
Do not change the file.
