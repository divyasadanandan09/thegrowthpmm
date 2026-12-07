#!/usr/bin/env python3
"""
Daily Reddit thread triage for u/divya_sadanandan.

Finds threads worth commenting on across the target subs, ranks them, and writes a
dated markdown brief. It does NOT post anything and never touches the account —
read-only, app-only OAuth. Posting stays manual, by design.

Setup (once):
  1. https://www.reddit.com/prefs/apps -> "create another app" -> type: script
  2. Copy the client id (under the app name) and the secret
  3. Put them in reddit/triage/.env  (gitignored):
         REDDIT_CLIENT_ID=xxxx
         REDDIT_CLIENT_SECRET=xxxx
  4. python3 triage.py

Uses the client_credentials grant: app-only, read-only, and your Reddit password
is never involved anywhere.
"""

import json
import os
import re
import sys
import time
import datetime as dt
import urllib.parse
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
STATE = HERE / "seen.json"
OUT_DIR = HERE.parent / "daily"
UA = "script:thegrowthpmm-triage:0.1 (read-only thread triage)"

# ---------------------------------------------------------------- config

SUBS = {
    "SaaS":             {"slot": "A — help",     "weight": 1.0},
    "ProductMarketing": {"slot": "C — senior",   "weight": 1.2},
    "roastmystartup":   {"slot": "B — critique", "weight": 1.0},
    "AI_Agents":        {"slot": "D — frontier", "weight": 0.8},
    "marketing":        {"slot": "gate target",  "weight": 0.9},
}

# Topic -> (keywords, which story-bank entry applies)
EXPERTISE = [
    (["positioning", "reposition", "messaging", "value prop", "value proposition",
      "nobody understands", "don't get what we do", "explain what we do"],
     "Three-signal diagnostic + the 25% repositioning story"),
    (["product market fit", "pmf", "growth stalled", "growth flat", "plateau",
      "stopped growing", "growth slowed"],
     "Post-PMF thesis — story drifting between product and marketing"),
    (["first marketing hire", "hire a marketer", "first pmm", "product marketer",
      "when to hire", "marketing hire"],
     "Stage test — and the disqualifying advice"),
    (["launch", "launched", "feature launch", "go to market", "gtm"],
     "Launches land as announcements — nobody owns the through-line"),
    (["trial", "activation", "onboarding", "conversion", "convert", "churn",
      "demo to paid", "free to paid"],
     "$11M experimentation program at Fi Money"),
    (["measure marketing", "marketing roi", "prove marketing", "attribution",
      "marketing metrics", "justify marketing"],
     "Measurement gap — the category's blind spot"),
    (["fractional", "part time cmo", "fractional cmo", "consultant vs agency"],
     "Fractional is not 'a PMM but cheaper'"),
    (["ai search", "chatgpt cites", "perplexity", "llm visibility", "aeo", "geo",
      "ai overviews", "get cited"],
     "AI visibility build — the 350x grounded/ungrounded finding"),
    (["landing page", "homepage", "website copy", "hero", "roast", "feedback on my"],
     "Message-house teardown method"),
]

# Threads to stay out of
AVOID = ["hiring", "who's hiring", "job", "salary", "resume", "laid off",
         "promo", "self-promo", "upvote", "follow me", "my newsletter"]

MAX_AGE_HOURS = 48
PER_SUB = 40
TOP_N = 8

# ---------------------------------------------------------------- auth

def load_env():
    env = HERE / ".env"
    if env.exists():
        for line in env.read_text().splitlines():
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip())

def token():
    cid = os.environ.get("REDDIT_CLIENT_ID")
    sec = os.environ.get("REDDIT_CLIENT_SECRET")
    if not cid or not sec:
        sys.exit("Missing REDDIT_CLIENT_ID / REDDIT_CLIENT_SECRET.\n"
                 "See the setup notes at the top of this file.")
    import base64
    body = urllib.parse.urlencode({"grant_type": "client_credentials"}).encode()
    req = urllib.request.Request(
        "https://www.reddit.com/api/v1/access_token", data=body, method="POST")
    basic = base64.b64encode(f"{cid}:{sec}".encode()).decode()
    req.add_header("Authorization", f"Basic {basic}")
    req.add_header("User-Agent", UA)
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)["access_token"]

def fetch(tok, sub, listing, limit):
    url = f"https://oauth.reddit.com/r/{sub}/{listing}?limit={limit}"
    req = urllib.request.Request(url)
    req.add_header("Authorization", f"bearer {tok}")
    req.add_header("User-Agent", UA)
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)["data"]["children"]

# ---------------------------------------------------------------- scoring

def score(post, sub_weight):
    text = f"{post.get('title','')} {post.get('selftext','')}".lower()
    if any(a in text for a in AVOID):
        return 0, []
    hits, pts = [], 0.0
    for kws, story in EXPERTISE:
        if any(k in text for k in kws):
            pts += 2.0
            if story not in hits:
                hits.append(story)
    if not hits:
        return 0, []
    if post.get("is_self"):
        pts += 1.0                      # text posts invite answers
    if "?" in post.get("title", ""):
        pts += 1.5                      # an actual question
    n = post.get("num_comments", 0)
    if n <= 3:   pts += 2.0             # early = your comment is seen
    elif n <= 12: pts += 1.0
    elif n > 60:  pts -= 1.5            # crowded, you'll be buried
    age_h = (time.time() - post.get("created_utc", 0)) / 3600
    if age_h < 6:   pts += 1.5
    elif age_h > 36: pts -= 1.0
    return pts * sub_weight, hits

# ---------------------------------------------------------------- main

def main():
    load_env()
    tok = token()
    seen = set(json.loads(STATE.read_text())) if STATE.exists() else set()
    rows = []

    for sub, meta in SUBS.items():
        got = []
        for listing in ("new", "hot"):
            try:
                got += fetch(tok, sub, listing, PER_SUB)
            except Exception as e:
                print(f"  ! r/{sub}/{listing}: {e}", file=sys.stderr)
            time.sleep(1.1)             # stay well inside 100 QPM
        for child in got:
            p = child["data"]
            pid = p["id"]
            if pid in seen:
                continue
            if (time.time() - p.get("created_utc", 0)) / 3600 > MAX_AGE_HOURS:
                continue
            s, stories = score(p, meta["weight"])
            if s <= 0:
                continue
            rows.append({
                "id": pid, "sub": sub, "slot": meta["slot"], "score": round(s, 1),
                "title": p.get("title", "").strip(),
                "url": "https://www.reddit.com" + p.get("permalink", ""),
                "comments": p.get("num_comments", 0),
                "age_h": round((time.time() - p.get("created_utc", 0)) / 3600, 1),
                "body": re.sub(r"\s+", " ", p.get("selftext", ""))[:600],
                "stories": stories,
            })

    rows = {r["id"]: r for r in rows}
    rows = sorted(rows.values(), key=lambda r: -r["score"])[:TOP_N]

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    today = dt.date.today()
    out = OUT_DIR / f"{today:%Y-%m-%d}.md"
    L = [f"# Reddit triage — {today:%a %d %b %Y}", "",
         f"{len(rows)} threads worth your time. **Read the thread before you write.**",
         "The scoring is keyword-based: it finds candidates, it does not understand them.", ""]

    if not rows:
        L.append("_Nothing scored today. A quiet day is a fine day to skip._")
    for i, r in enumerate(rows, 1):
        L += [f"## {i}. r/{r['sub']} · score {r['score']} · {r['slot']}", "",
              f"**[{r['title']}]({r['url']})**", "",
              f"`{r['comments']} comments · {r['age_h']}h old`", ""]
        if r["body"]:
            L += ["> " + r["body"][:400] + ("…" if len(r["body"]) > 400 else ""), ""]
        L += ["**Your angle:** " + "; ".join(r["stories"]), "",
              "**Draft:**", "", "```", "[write it — the story above is the spine,",
              " your specifics are the content]", "```", "", "---", ""]

    L += ["", "## Before you post", "",
          "- Does this use a real number or story of yours? If not, skip it.",
          "- Are you answering the person, or performing expertise?",
          "- Any mention of the consultancy, the category or a competitor → disclose in the same comment.",
          "- Cadence check against the 60-day plan: are you over your comment target this week?", ""]

    out.write_text("\n".join(L))
    seen |= {r["id"] for r in rows}
    STATE.write_text(json.dumps(sorted(seen)[-4000:]))
    print(f"Wrote {out}  ({len(rows)} threads)")

if __name__ == "__main__":
    main()
