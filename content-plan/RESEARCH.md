# Monthly founder-question research: the runbook

The scheduled task "Monthly blog research" starts a fresh Claude session on the 9th of each month (9:13 AM India time) and tells it to follow this file. It finds the questions post-PMF founders are asking about positioning, messaging and scaling, turns the good ones into articles in `queue.json`, re-orders what's coming, and opens **one pull request** for Divya to approve. The weekly run (`RUNBOOK.md`) then writes whatever the merged queue says.

**Gate:** the run never merges, never pushes to `main`, never posts anywhere. Divya accepts the new calendar by merging its PR. If she doesn't merge it, nothing changes.

## 0. Before anything

1. Read `CLAUDE.md`, `clients/the-growth-pmm/client-context.md`, `content-plan/queue.json` and this file's "Research log" section below.
2. `git fetch origin main` and start from the latest `main`. Make a branch `claude/blog-research-<YYYY-MM>`.
3. List the live posts in `src/content/posts/` so nothing new duplicates one.

## 1. Research (about 40 searches, all sources below)

Look for questions founders actually ask, in their own words, from the last 3 months where possible. For each source, note the question wording and the link.

| Source | How to search it | What it's for |
|---|---|---|
| Web search | `founders ask positioning`, `messaging not landing startup`, `growth stalled after product market fit`, `first marketing hire`, `fractional product marketing`, plus anything new in the news (AI, funding climate) | Fresh themes and the pages that rank today |
| Reddit | r/startups, r/SaaS, r/Entrepreneur, r/ProductMarketing, r/marketing. Reddit often blocks automated access: if it does, search the web for the question plus "reddit" and use pages that quote threads. Say in the PR which you could reach. | The rawest founder wording; AI assistants cite Reddit heavily |
| Quora | Same: direct if reachable, otherwise via web search | Long-tail question phrasing |
| LinkedIn | Posts from the last month on founder positioning, messaging, fractional PMM. Public pages only. | What her buyers see in their feed |
| YouTube | vidIQ keyword research in `questions` mode for "product market fit", "positioning", "go to market", "product marketing" if the vidIQ connector is available; otherwise web search for YouTube titles | Search demand signals |
| Founder Q&A banks | echai.ventures (positioning and GTM sections), First Round Review, Lenny's Newsletter, Indie Hackers, Product Hunt discussions, Hacker News "Ask HN" | Questions grouped by founders, including India-based ones |
| Search Console (if Divya pasted numbers in an issue or the PR) | Queries with impressions but no clicks | Topics Google already associates with the site |

## 2. Turn questions into articles

Keep a question only if all four hold:
1. A **post-PMF** founder or CEO would ask it (not a job seeker, not pre-idea).
2. It's about positioning, messaging, launches, sales and marketing alignment, the first marketing hires, or growth after product-market fit.
3. It isn't already answered by a live post or an item in the queue. If it sharpens one, improve that item's `angle` and `founderQuestions` instead of adding a new one.
4. Its article can link naturally to one owner page: `/product-marketing-consultant/` (positioning, messaging, one-off fixes; anchors "product marketing consultant" or "positioning consultant") or `/fractional-head-of-product-marketing/` (ongoing ownership, hiring, the role; anchors "fractional Head of Product Marketing" or "fractional PMM").

Add at most **8 new items** a month. Each new item follows the existing shape in `queue.json`: `n` (next free number), `slug`, `title` (sentence case; visible copy says "post-PMF startups", never "B2B SaaS"), `primaryKeyword`, `secondaryKeywords`, `intent`, `links` (the owner page, exactly one object unless the article truly compares both), `angle` (stance, research-led or experience-led, sources to open, other live pages to link), `founderQuestions` (the verbatim questions), `sources` (links), `stage`, `draftOn`, `status: "planned"`, `pr: null`.

`stage` is where the reader is in buying: `problem` (naming a pain), `comparing` (weighing ways to fix it, including industry pages), `evaluating` (checking how working with Divya goes: process, pricing model, timelines; never a price or rate), or `choosing` (proof: case studies and results from her approved proof list in client context section 5). The weekly run needs at least one non-`problem` item due each week.

## 3. Re-prioritise

Order the `planned` items by, in this order:
1. How often founders asked it this month (several sources beats one).
2. Buyer intent (`comparing`, `evaluating` and `choosing` beat `problem`; problem-aware topics beat definitions).
3. Timeliness (a theme in the news now goes sooner).
4. Owner-page balance: no more than two weeks in a row pointing at the same owner page.

Then reassign `draftOn` dates: Mondays from next week, **two items per Monday**, at least one of them a non-`problem` stage item, the other a founder-question piece, keeping roughly 10 weeks of items in the queue. Never change items whose status is `drafted`, `published` or `skipped`, and never move an item Divya approved for a specific week (the `angle` says so) without saying why in the PR.

## 3b. AI citations check (monthly)

Use the 25 prompts in `content-plan/citations/prompts.md`. For each engine the run can reach (web search results for the prompt, plus any AI answer engine it can open without signing in), note whether thegrowthpmm.com is cited, which page, and which competitors are named. Append one row per prompt and engine to `content-plan/citations/log.csv` (`date,engine,prompt_id,cited,page,competitors_named`). List the engines you could not reach (ChatGPT, Claude, Gemini, Perplexity, Google AI Overviews) in the PR so Divya can run those by hand. A cited page that has gone 8+ weeks without a change goes to the top of `REFRESH.md` "Up next".

## 4. Check and open the PR

1. `node -e "JSON.parse(require('fs').readFileSync('content-plan/queue.json','utf8'))"` must succeed.
2. Search the changed lines for "B2B SaaS", "Head of PMM", "7.35", and any price or rate: there must be none.
3. Make sure every item has a `stage`. Append this month's entry to the "Research log" below: date, sources reached and blocked, top five themes, items added, items moved.
4. Commit, push, open a PR against `main` titled `Blog calendar: <Month YYYY> research`. Body, in this order: the attribution lines the session requires; **What changed** (a table: week, article, keyword, new or moved); **Why** (the themes, each with two or three founder questions and links); **What I left out and why**; **AI citations** (cited / not cited counts this month and last, engines checked by hand still to do); **To approve:** "Merge this PR. The weekly run picks up the new order on Saturday."
5. Assign `divyasadanandan09`, then request her review (two separate calls).

## Research log

### December 2026 (first run, by hand)

Sources reached: web search, LinkedIn (signed-in browser), YouTube via vidIQ, echai.ventures, First Round Review, Indie Hackers, Product Hunt, Hacker News (low signal for this audience). Blocked: Reddit (refused to automated browsers) and Quora (sign-in wall), so Reddit themes came from pages that quote threads.

Top themes:
1. "Nobody gets what we do": one-liners, homepages, sales hearing "I don't get it". The most repeated question everywhere.
2. Competing with a bigger incumbent, and losing to "no decision".
3. Messaging that breaks as the company grows: every rep pitches differently; product, sales and founders disagree; a pivot or second product.
4. Who to hire first for marketing, and why the first hire failed.
5. AI products that all sound alike; and, for India-based founders, selling to US and European buyers.

Added items 10 to 26. Moved up: 8 (messaging fix, 1 Feb to 21 Dec) and 5 (positioning without a rebrand, 11 Jan to 28 Dec). Moved back: 7 (briefing a consultant, low founder demand, to 1 Mar) and 6 (the role, mostly job-seeker searches, to 1 Feb). Two articles a week from 4 Jan.

### 18 Dec 2026 (by hand, with Divya)

Added `stage` to every item. Weekly shape changed to two new pieces (at least one past the problem stage) plus one refresh. Added items 27 to 31: a repositioning case study (Fi Money, in-house work, 25% figure only), how fractional product marketing is priced (no figures), and fintech, health tech and travel tech pages. n3 moved to 21 Dec.
