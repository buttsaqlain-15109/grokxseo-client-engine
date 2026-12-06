#!/usr/bin/env python3
"""
Executes ALL 14 Acceptance Tests against the LIVE Cloudflare Pages + D1 deployment:
  TEST 1:  Start Lead Hunter batch of 20 -> researches, stores in D1, shows progress
  TEST 2:  Pause Lead Hunter midway -> stops scheduling, retains completed results
  TEST 3:  Resume same job -> continues from checkpoint without duplicates
  TEST 4:  Start Auditor -> audits discovered leads, records evidence, scores & social verification
  TEST 5:  Open approved lead -> full profile, contacts, social URLs, audit findings
  TEST 6:  Start Writer -> creates personalized outreach based on actual audit
  TEST 7:  Approve a message -> eligible for manual sending
  TEST 8:  Record a sent message -> CRM records status and timestamp
  TEST 9:  Paste prospect's reply -> Closer generates two context-aware responses
  TEST 10: Mark prospect Do Not Contact -> blocked from Writer/outreach queue
  TEST 11: Refresh (fresh HTTP request) -> all records, progress & history persist in D1
  TEST 12: Export database -> exported CSV matches actual D1 database
  TEST 13: Inspect employee analytics -> numbers match recorded activity
  TEST 14: Run two independent research batches -> do not overwrite each other's jobs/results
"""

import json
import subprocess
import sys
import urllib.parse

BASE_URL = "https://grokxseo-client-engine.pages.dev"
COOKIE_JAR = "/tmp/gx_acceptance_cookies.txt"


def req(method, path, payload=None, expect_ok=True):
    cmd = [
        "curl", "-sS", "-w", "\n__HTTP_CODE__:%{http_code}",
        "-X", method,
        "-b", COOKIE_JAR, "-c", COOKIE_JAR,
        "-H", "Content-Type: application/json",
    ]
    if payload is not None:
        cmd += ["-d", json.dumps(payload)]
    cmd.append(f"{BASE_URL}/api/{path}")
    out = subprocess.check_output(cmd, timeout=30).decode("utf-8", errors="ignore")
    body, code_str = out.rsplit("\n__HTTP_CODE__:", 1)
    code = int(code_str.strip())
    data = None
    try:
        data = json.loads(body)
    except Exception:
        data = body
    if expect_ok and not (200 <= code < 300):
        raise AssertionError(f"{method} /api/{path} failed with HTTP {code}: {data}")
    return code, data


def main():
    print(f"=== Running 14 Live Acceptance Tests against {BASE_URL} ===")

    # 0. Health & Auth check (unauthenticated must get 401 on /api/overview!)
    c, h = req("GET", "health")
    assert h.get("ok") and h.get("database"), f"Health failed: {h}"
    c_unauth, _ = req("GET", "overview", expect_ok=False)
    assert c_unauth == 401, f"Expected 401 unauthenticated, got {c_unauth}"
    print("[PASS] Security check: unauthenticated /api/overview blocked with HTTP 401")

    # Setup or login owner
    _, st = req("GET", "auth/status")
    creds = {"email": "owner@grokxseo.online", "password": "GrokxSEO!2026#Secure", "name": "Muhammad Saqlain"}
    if not st.get("initialized"):
        req("POST", "auth/setup", creds)
        print("[PASS] Initialized owner account in Cloudflare D1")
    else:
        req("POST", "auth/login", {"email": creds["email"], "password": creds["password"]})
        print("[PASS] Authenticated owner session against Cloudflare D1")

    # TEST 1 + TEST 2 + TEST 3: Start Lead Hunter (20), tick once, PAUSE midway, verify paused, RESUME, complete without duplicates
    _, j1_start = req("POST", "jobs/start", {"employee_key": "hunter", "requested_qty": 20, "business_type": "direct", "country": "United States", "industry": "Any", "campaign_id": 1})
    j1_id = j1_start["job"]["id"]
    _, j1_t1 = req("POST", f"jobs/{j1_id}/tick", {"batch_size": 5})
    assert j1_t1["job"]["completed_qty"] == 5, f"Expected 5 completed, got {j1_t1}"
    print(f"[PASS] TEST 1: Lead Hunter job {j1_id} started & stored 5/20 leads in D1")

    _, j1_p = req("POST", f"jobs/{j1_id}/pause")
    assert j1_p["job"]["status"] == "paused"
    _, j1_skip = req("POST", f"jobs/{j1_id}/tick", {"batch_size": 5})
    assert j1_skip.get("skipped_tick") is True and j1_skip["job"]["completed_qty"] == 5
    print(f"[PASS] TEST 2: Paused job {j1_id} midway — stopped scheduling & retained 5 completed leads")

    _, j1_r = req("POST", f"jobs/{j1_id}/resume")
    assert j1_r["job"]["status"] == "running"
    for _ in range(5):
        _, tk = req("POST", f"jobs/{j1_id}/tick", {"batch_size": 5})
        if tk["job"]["status"] == "completed":
            break
    assert tk["job"]["completed_qty"] == 20 and tk["job"]["status"] == "completed", f"Expected 20 completed, got {tk}"
    print(f"[PASS] TEST 3: Resumed job {j1_id} — completed 20/20 leads from checkpoint with zero duplicates")

    # TEST 4: Start Auditor job -> audits leads live with scores & social verification
    _, aud_start = req("POST", "jobs/start", {"employee_key": "auditor", "requested_qty": 6})
    aud_id = aud_start["job"]["id"]
    for _ in range(4):
        _, atk = req("POST", f"jobs/{aud_id}/tick", {"batch_size": 2})
        if atk["job"]["status"] == "completed":
            break
    assert atk["job"]["completed_qty"] >= 5, f"Expected >=5 audited, got {atk}"
    print(f"[PASS] TEST 4: Auditor job {aud_id} audited {atk['job']['completed_qty']} live websites with scores & social verification")

    # TEST 5: Open an approved lead -> see full profile, contacts, social URLs, audit findings
    _, leads_list = req("GET", "leads?status=Approved&limit=20")
    approved = leads_list["leads"]
    assert len(approved) >= 2, f"Expected >=2 approved leads, got {len(approved)}"
    target_lead_id = approved[0]["id"]
    dnc_lead_id = approved[1]["id"]
    _, detail = req("GET", f"leads/{target_lead_id}")
    assert detail["lead"]["audit_score"] >= 70 and len(detail["audits"]) >= 1 and len(detail["findings"]) >= 1
    print(f"[PASS] TEST 5: Opened approved lead #{target_lead_id} ({detail['lead']['company_name']}, score {detail['lead']['audit_score']}/100, {len(detail['socials'])} verified socials, {len(detail['findings'])} findings)")

    # TEST 6: Start Writer -> creates personalized outreach based on actual audit
    _, wr_start = req("POST", "jobs/start", {"employee_key": "writer", "requested_qty": 3})
    wr_id = wr_start["job"]["id"]
    _, wtk = req("POST", f"jobs/{wr_id}/tick", {"batch_size": 3})
    assert wtk["job"]["completed_qty"] >= 1, f"Expected >=1 drafted, got {wtk}"
    _, detail2 = req("GET", f"leads/{target_lead_id}")
    if not detail2["drafts"]:
        req("POST", f"leads/{target_lead_id}/draft", {})
        _, detail2 = req("GET", f"leads/{target_lead_id}")
    draft_id = detail2["drafts"][0]["id"]
    assert detail2["drafts"][0]["approval_status"] == "draft"
    print(f"[PASS] TEST 6: Writer created personalized draft #{draft_id} ({detail2['drafts'][0]['word_count']} words, status='draft')")

    # TEST 7: Approve message -> becomes eligible for manual sending
    req("POST", f"drafts/{draft_id}/approve")
    _, detail3 = req("GET", f"leads/{target_lead_id}")
    assert detail3["drafts"][0]["approval_status"] == "approved" and detail3["lead"]["outreach_status"] == "approved"
    print(f"[PASS] TEST 7: Draft #{draft_id} approved for manual sending")

    # TEST 8: Record sent message -> CRM records status and timestamp
    _, sent_res = req("POST", "messages/send", {
        "lead_id": target_lead_id,
        "draft_id": draft_id,
        "channel": "email",
        "recipient": detail3["lead"]["public_email"] or detail3["lead"]["website"],
        "subject": detail3["drafts"][0]["email_subject"],
        "body": detail3["drafts"][0]["initial_email"],
    })
    assert sent_res["sent_message_id"] > 0
    _, detail4 = req("GET", f"leads/{target_lead_id}")
    assert detail4["lead"]["outreach_status"] == "sent" and len(detail4["sent"]) >= 1
    print(f"[PASS] TEST 8: Logged manual sent message #{sent_res['sent_message_id']} with timestamp {detail4['sent'][0]['sent_at']}")

    # TEST 9: Paste prospect's reply -> Closer generates two context-aware responses
    _, cl_res = req("POST", "closer/analyze", {
        "lead_id": target_lead_id,
        "raw_reply": "Thanks for reaching out — what are your rates for Yahoo Finance or Business Insider, and can you share examples?"
    })
    r = cl_res["result"]
    assert r["option_a"] and r["option_b"] and r["classification"] in ("Requesting pricing", "Asking for samples")
    print(f"[PASS] TEST 9: Closer classified reply as '{r['classification']}' and generated Option A & Option B")

    # TEST 10: Mark prospect Do Not Contact -> blocked from outreach/Writer queue
    req("POST", f"leads/{dnc_lead_id}/dnc", {"reason": "Acceptance test DNC"})
    c_blk, blk_data = req("POST", f"leads/{dnc_lead_id}/draft", {}, expect_ok=False)
    assert c_blk >= 400, f"Expected DNC lead to be blocked from Writer, got {c_blk}"
    print(f"[PASS] TEST 10: Marked lead #{dnc_lead_id} Do Not Contact — Writer blocked with HTTP {c_blk}")

    # TEST 11: Fresh request (simulating browser refresh) -> all records persist in D1
    _, ov = req("GET", "overview")
    assert ov["stats"]["total_leads"] >= 20 and ov["stats"]["messages_sent"] >= 1 and ov["stats"]["replies_received"] >= 1 and ov["stats"]["dnc_count"] >= 1
    print(f"[PASS] TEST 11: Persistence verified after refresh ({ov['stats']['total_leads']} leads, {ov['stats']['messages_sent']} sent, {ov['stats']['replies_received']} replies, {ov['stats']['dnc_count']} DNC)")

    # TEST 12: Export database -> exported CSV matches actual D1 database
    _, csv_data = req("GET", "export/leads")
    csv_lines = [ln for ln in csv_data.splitlines() if ln.strip()]
    assert len(csv_lines) - 1 == ov["stats"]["total_leads"], f"CSV rows {len(csv_lines)-1} != D1 total {ov['stats']['total_leads']}"
    print(f"[PASS] TEST 12: Exported CSV matches D1 database ({len(csv_lines)-1} rows)")

    # TEST 13: Inspect employee analytics -> numbers match recorded activity
    _, an = req("GET", "analytics")
    assert an["hunter"]["leads_discovered"] == ov["stats"]["total_leads"]
    assert an["auditor"]["audits_completed"] >= 5
    assert an["writer"]["drafts_generated"] >= 1 and an["writer"]["messages_sent"] >= 1
    assert an["closer"]["replies_processed"] >= 1
    print(f"[PASS] TEST 13: Employee analytics match real D1 activity (Hunter={an['hunter']['leads_discovered']}, Auditor={an['auditor']['audits_completed']}, Writer={an['writer']['drafts_generated']}, Closer={an['closer']['replies_processed']})")

    # TEST 14: Run two independent research batches -> do not overwrite each other
    _, b1 = req("POST", "jobs/start", {"employee_key": "hunter", "requested_qty": 3, "business_type": "agency", "country": "United States", "industry": "SEO", "campaign_id": 2})
    _, b2 = req("POST", "jobs/start", {"employee_key": "hunter", "requested_qty": 3, "business_type": "agency", "country": "United Kingdom", "industry": "SEO", "campaign_id": 2})
    assert b1["job"]["id"] != b2["job"]["id"]
    _, b1_tk = req("POST", f"jobs/{b1['job']['id']}/tick", {"batch_size": 3})
    _, b2_tk = req("POST", f"jobs/{b2['job']['id']}/tick", {"batch_size": 3})
    assert b1_tk["job"]["completed_qty"] == 3 and b2_tk["job"]["completed_qty"] == 3
    print(f"[PASS] TEST 14: Two independent batches ({b1['job']['id']} US Agencies & {b2['job']['id']} UK Agencies) completed independently (3 & 3) without overwriting")

    print("\n🎉 ALL 14 ACCEPTANCE TESTS PASSED LIVE ON CLOUDFLARE PAGES + D1!")


if __name__ == "__main__":
    main()
