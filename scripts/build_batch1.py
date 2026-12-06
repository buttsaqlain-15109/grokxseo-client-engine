#!/usr/bin/env python3
"""
Builds the verified 20-lead Batch 1 dataset and Google Sheets-ready CSV tracker,
enforcing strict guide compliance (verified facts only, <= 60 words per message).
"""

import csv
import json
from pathlib import Path

BASE = Path("/Users/muhammadsaqlain/Desktop/GrokxSEO employee ")
AUDITED_PATH = BASE / "data" / "batch1_audited_all.json"
FINAL_JSON = BASE / "data" / "batch1_final_20.json"
CSV_PATH = BASE / "tracker" / "client_engine_tracker.csv"

# 20 unique, hand-crafted outreach messages (strictly <= 60 words each)
# Formula: Line 1 (real specific detail) -> Line 2 (1 verified Auditor gap) ->
#          Line 3 (our guaranteed placement + timeline) -> Line 4 (simple CTA)
MESSAGES = {
    "YouShift": (
        "Hi YouShift team — love what you're building as the OS for healthcare workforce management. "
        "I noticed your homepage doesn't showcase any Tier-1 press logos yet. "
        "We place founders in guaranteed high-authority outlets like Yahoo Finance and AP within 48–72h with full editorial sign-off and a 90-day money-back SLA. "
        "Open to a quick 10-min chat?"
    ),
    "Quantstruct": (
        "Hi Quantstruct founders — auto-testing and updating stale product docs with AI is a super practical angle. "
        "When I checked your site, I didn't see third-party media coverage or Organization entity schema backing your brand in AI search. "
        "We secure guaranteed placements on AI-cited high-DA outlets in 48–72h with full approval. "
        "Want me to send 3 matching outlets?"
    ),
    "Tweeks.io": (
        "Hi Tweeks.io team — building web modifications and Chrome plugins with AI is a neat niche. "
        "I checked your site and noticed there's no press section or Tier-1 media validation yet. "
        "We help SaaS teams land guaranteed editorial features on high-DA publications (live in 48–72h, 100% sign-off, 90-day guarantee) to boost SEO and buyer trust. "
        "Worth a quick 10-min call?"
    ),
    "Promptless": (
        "Hi Promptless team — keeping customer-facing docs continuously updated with AI solves a real pain for fast-shipping teams. "
        "I noticed your site doesn't currently feature a press page or third-party media citations that AI search engines pick up. "
        "We deliver guaranteed placements on 1,591+ AI-indexed publications in 48–72h with full draft approval. "
        "Open to a quick 10-min chat?"
    ),
    "Dexto": (
        "Hi Dexto founders — positioning as the operating system for AI-native companies is bold and timely. "
        "Checking your homepage, I didn't spot any 'As Seen In' media proof or pressroom yet. "
        "We help AI startups land guaranteed Tier-1 features (Yahoo Finance, AP, Business Insider) in 2–5 days with 100% editorial sign-off. "
        "Want 3 tailored outlet options?"
    ),
    "A1Base": (
        "Hi A1Base founders — building the social network layer for AI apps is a really interesting space. "
        "I checked a1base.com and noticed there's no press section or Tier-1 media validation visible on the homepage yet. "
        "We get startups published on guaranteed high-DA, AI-cited news sites within 48–72h with full copy approval. "
        "Open to a brief 10-min call?"
    ),
    "Trava": (
        "Hi Trava founders — protecting importer margins with AI trade compliance agents is a high-trust B2B sale. "
        "I noticed your site doesn't show third-party press logos or a newsroom yet, which enterprise buyers often check. "
        "We secure guaranteed editorial placements on major business outlets in 48–72h with full sign-off and a 90-day guarantee. "
        "Quick 10-min chat?"
    ),
    "Elip AI": (
        "Hi Gaurav — love the concept behind Elip as an AI career agent. "
        "I took a look at tryelip.ai and didn't see any 'Featured In' Tier-1 press validation on the homepage yet. "
        "We place startups in guaranteed high-authority publications (Yahoo Finance, AP, and AI-cited outlets) in 48–72h with full editorial approval. "
        "Open to a 10-min call?"
    ),
    "Ladder": (
        "Hi Ladder AI team — an AI personal assistant for home services sales is a sharp vertical focus. "
        "I noticed your site doesn't currently highlight third-party press or a newsroom to reinforce credibility with new buyers. "
        "We deliver guaranteed high-DA editorial features live in 48–72h with 100% draft approval and a 90-day money-back SLA. "
        "Worth a 10-min chat?"
    ),
    "Paragon": (
        "Hi Paragon team — building an AI industrial automation platform for manufacturing and distribution is a big enterprise play. "
        "I checked runparagon.com and didn't see visible Tier-1 media logos on the homepage yet. "
        "We secure guaranteed placements on major business and AI-indexed publications in 2–5 days with full editorial sign-off. "
        "Open to a quick 10-min call?"
    ),
    "Adam": (
        "Hi Adam founders — AI CAD for mechanical engineers is a standout product. "
        "When I looked at adam.new, I noticed there's no press page or 'As Seen In' media validation on the homepage yet. "
        "We place founders in guaranteed high-DA, AI-cited outlets within 48–72h with 100% editorial sign-off and a 90-day guarantee. "
        "Want to see 3 fitting outlets?"
    ),
    "Overstand Labs": (
        "Hi Overstand Labs team — AI transformation diligence for private equity requires instant executive credibility. "
        "I checked overstandlabs.com and noticed there's no pressroom or Tier-1 media validation shown on the homepage yet. "
        "We arrange guaranteed editorial features in finance and business mastheads in 2–5 days with full copy approval. "
        "Open to a quick 10-min chat?"
    ),
    "Delineate": (
        "Hi Delineate team — accelerating clinical trial design with quantitative AI agents is high-stakes work. "
        "I noticed your site lacks visible Tier-1 press proof and Organization schema for AI search citations. "
        "We secure guaranteed editorial placements on high-authority, AI-indexed outlets in 48–72h with 100% editorial sign-off and a 90-day SLA. "
        "Worth a brief 10-min call?"
    ),
    "Onlook": (
        "Hi Onlook team — building the developer tool for visual engineers has great momentum. "
        "Checking onlook.com, I noticed there's no 'As Seen In' media bar or Organization entity schema reinforcing AI search citations yet. "
        "We deliver guaranteed features on high-DA, AI-cited tech and business outlets in 48–72h with full approval. "
        "Open to a 10-min chat?"
    ),
    "Outship": (
        "Hi Outship team — evaluating engineers by how they actually use AI is a smart recruiting angle. "
        "I noticed outship.ai doesn't currently have a press page, media logos, or Organization schema for AI search visibility. "
        "We place startups on guaranteed high-DA, AI-indexed publications in 48–72h with full editorial sign-off. "
        "Want 3 relevant outlet ideas?"
    ),
    "Leaping AI": (
        "Hi Leaping AI team — voice AI for enterprise call centers is a crowded space where third-party trust matters. "
        "I checked leapingai.com and didn't see a press page or Tier-1 media logos on the homepage yet. "
        "We deliver guaranteed editorial placements (Yahoo Finance, AP, Business Insider) in 2–5 days with 100% sign-off. "
        "Open to a 10-min call?"
    ),
    "Flowtel": (
        "Hi Flowtel team — building the AI operating layer for hospitality is a clear vertical opportunity. "
        "I checked flowtel.ai and noticed there's no pressroom or 'As Seen In' media validation on the homepage yet. "
        "We secure guaranteed high-authority publications live in 48–72h with full draft approval and a 90-day money-back SLA. "
        "Worth a quick 10-min chat?"
    ),
    "Contrario": (
        "Hi Contrario team — pairing an AI hiring platform with expert recruiters is a strong positioning angle. "
        "I noticed contrario.ai doesn't show a press section, media logos, or Organization schema for AI search visibility yet. "
        "We place startups in guaranteed high-DA, AI-cited outlets in 48–72h with full editorial approval. "
        "Open to a 10-min chat?"
    ),
    "a0.dev": (
        "Hi a0.dev team — shipping mobile apps to the App Store and Google Play with AI is a compelling promise. "
        "I checked a0.dev and noticed there's no press page, Tier-1 media proof, or Organization schema yet. "
        "We secure guaranteed high-DA, AI-indexed editorial features in 48–72h with 100% sign-off and a 90-day guarantee. "
        "Want 3 matching outlets?"
    ),
    "Weave": (
        "Hi Weave team — measuring engineering teams and AI agents is a timely category. "
        "I checked weaveos.com and noticed there's no pressroom or 'As Seen In' media validation on the homepage yet. "
        "We place B2B startups in guaranteed Tier-1 and AI-cited publications within 48–72h with full editorial sign-off. "
        "Open to a quick 10-min call?"
    ),
}


def main():
    audited = json.loads(AUDITED_PATH.read_text(encoding="utf-8"))
    by_name = {item["business"]: item for item in audited if item.get("verified")}

    final_rows = []
    for name, msg in MESSAGES.items():
        if name not in by_name:
            raise ValueError(f"Missing verified audit record for: {name}")
        wc = len(msg.split())
        if wc > 60:
            raise ValueError(f"Message for {name} exceeds 60 words ({wc} words)!")

        item = dict(by_name[name])
        item["message"] = msg
        item["word_count"] = wc
        item["sent"] = "No"
        item["reply"] = ""
        item["call"] = "No"
        final_rows.append(item)

    FINAL_JSON.parent.mkdir(parents=True, exist_ok=True)
    FINAL_JSON.write_text(json.dumps(final_rows, indent=2, ensure_ascii=False), encoding="utf-8")

    CSV_PATH.parent.mkdir(parents=True, exist_ok=True)
    fieldnames = [
        "Business", "Type", "Website", "Contact (public)",
        "Problems", "Message", "Word Count", "Sent?", "Reply", "Call", "Source Link"
    ]
    with CSV_PATH.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        for r in final_rows:
            problems_combined = f"1) {r['problem_1']} | 2) {r['problem_2']}"
            writer.writerow({
                "Business": r["business"],
                "Type": r["type"],
                "Website": r["website"],
                "Contact (public)": r["public_contact"],
                "Problems": problems_combined,
                "Message": r["message"],
                "Word Count": r["word_count"],
                "Sent?": r["sent"],
                "Reply": r["reply"],
                "Call": r["call"],
                "Source Link": r["source_link"],
            })

    max_wc = max(r["word_count"] for r in final_rows)
    print(f"SUCCESS: Built {len(final_rows)} verified leads (max message length: {max_wc} words).")
    print(f"JSON: {FINAL_JSON}")
    print(f"CSV:  {CSV_PATH}")


if __name__ == "__main__":
    main()
