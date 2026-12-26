# Weekly blog run: the runbook

The scheduled task "Weekly blog draft" starts a fresh Claude session every Saturday morning (India time) and tells it to follow this file. Each run drafts the coming week's two new pieces and refreshes one live post. Edit this file to change how articles are written; the scheduled task itself never needs editing.

**The weekly shape (Divya, 18 Dec 2026):** two new pieces plus one refresh. At least one of the two new pieces is a buying-stage piece (comparing, evaluating or choosing) whenever one is planned, because the queue was almost all problem-stage explainers. Every run also reads the numbers first (section 1b) and logs what it expects each piece to do (`content-plan/TEST-LOG.md`), so results can later be marked observed rather than assumed.

**Publishing gate:** every article goes to Divya as a pull request. Merging it publishes it (Cloudflare deploys `main` in about 2 minutes). The run never merges, never pushes to `main`, and never publishes anything outside the repo.

## 0. Before anything

1. Read `CLAUDE.md`, `clients/the-growth-pmm/client-context.md` and `clients/the-growth-pmm/voice-profiles/divya-sadanandan.md` in full. The client context overrides the skills' generic defaults wherever they differ (style, structure, terminology, proof).
2. Read `src/content/posts/_README.md` (post format) and skim two existing posts to match the house layout: `growth-stalled-after-pmf.md` (single column) and `fractional-head-of-product-marketing.mdx` (banded).
3. `git fetch origin main` and start from the latest `main`.

## 1. Housekeeping

For each article in `content-plan/queue.json` with status `drafted` and a `pr` number, check the PR (`gh api repos/divyasadanandan09/thegrowthpmm/pulls/<n>`). If `merged_at` is set, set its status to `published`. If it was closed without merging, set status `skipped` and note it in the PR body of this run.

## 1b. Measure (before picking anything)

1. Look in `content-plan/metrics/` for exports Divya dropped since the last run (`content-plan/metrics/README.md` says what they are). The repo is public, so she decides what goes there; if the folder has nothing newer than the last `TEST-LOG.md` entry, write "no new numbers this week" and move on. Never ask for, or add, revenue, client or lead data.
2. If there is a Search Console export, list the queries and pages at positions 8 to 20 with the most impressions, and any page with 100+ impressions and click rate under 2%. These are refresh candidates for section 8.
3. If there is a GA4 "AI visits" export, note AI-assistant sessions and `book_call_click` events by landing page.
4. Check the open rows of `content-plan/TEST-LOG.md`: where a piece is now 4+ weeks old and the numbers cover it, fill its result and mark it **observed**; otherwise leave it **open**.
5. Put three lines in the run's summary and in each PR body under **This week's numbers**: what moved, what didn't, and what that suggests (marked hypothesis).

## 2. Pick the work

**Review backlog guard.** First list open PRs whose title starts with `Blog:` or `Refresh:` (`gh api 'repos/divyasadanandan09/thegrowthpmm/pulls?state=open&per_page=100'`). If 6 or more are open, draft and refresh nothing this run: Divya hasn't reviewed the last two weeks yet, and more PRs only bury them. End with a one-line summary naming the open PRs. The queue's dates simply slide; the next run picks up where this one would have.

**Due** means status `planned` and `draftOn` on or before the Monday after the run (the run is on Saturday, so it drafts that coming week's pieces). Take at most **2** new pieces per run:
1. If any due article has a `stage` other than `problem`, take the oldest such article first.
2. Fill the remaining slot with the oldest due article of any stage.
3. If no due article is a buying-stage piece but a `planned` one exists with a later date, take the earliest of those as the second piece instead, and say so in the PR. Problem-stage articles left behind keep their date and go first next run.

If nothing is due, open no article PR, but still do the refresh (section 8). If every article is `published` or `skipped`, draft nothing new, still do the refresh, and say in the session summary that the queue is finished (the monthly research run, `content-plan/RESEARCH.md`, normally keeps it topped up).

Do sections 3 to 7 once per article, then section 8 (the refresh) once. Each article and the refresh get their own branch and PR.

**Two articles in one run:** Divya publishes them on different days (decided 9 Dec 2026): the first on Monday, the second on Thursday. LinkedIn is planned separately (decided 11 Dec 2026): her weekly LinkedIn plan gives articles a Tuesday slot, and she picks which article and which angle. Open the PR for the buying-stage piece first (it publishes Monday), then the other. In the second PR's title add ` (publish Thursday)`, set its `published` frontmatter to that Thursday's date, and open its body with one line: "Hold this one: merge it on Thursday."

## 3. Brief (skill: `growthpmm-seo-blog:content-brief`)

Run the content-brief skill on the article's `title`, with its `primaryKeyword`, `secondaryKeywords`, `intent` and `angle` from the queue. Search the web for what currently ranks and what AI assistants answer for the primary keyword. Keep the brief in the PR description (collapsed), not in the repo.

Unattended answers to the skill's questions:
- Proof stage: **Scale**. Use only the proof table in client context section 5.
- Persona: economic buyer (founder or CEO of a post-PMF startup).
- Slug: use the queue's `slug` exactly (other articles link to it).

## 4. Draft (skill: `growthpmm-seo-blog:write-seo-blog`)

Write the article with the write-seo-blog skill, then map its output onto the site's format:

| Skill output | Goes to |
|---|---|
| Meta title | `seoTitle`, ending ` \| The Growth PMM` |
| H1 | `title`, sentence case, ends with a period (or a question mark for a question) |
| Meta description | `description` (160 characters or fewer) |
| Answer-first intro | First body paragraph. Its first sentence must be liftable on its own by an AI assistant. |
| Key takeaways | A short plain list right after the intro, no bold. Skip it if the article is under 1,400 words. |
| Body H2s | `##` headings, at least one phrased as the question a founder would type |
| FAQs | `faqs:` in frontmatter (3 or 4), not in the body. Each question contains the keyword or a close variant. |
| Conclusion and CTA | A last short section, plus `closing:` in frontmatter. CTA is the 20-minute call ("Book free consultation" is the button label the layout already renders) or the free Growth Audit at `/growth-audit/`. |

Also fill `excerpt`, `tag` (two or three words), `published` (the run's date, YYYY-MM-DD; Divya can change it if she merges much later), `about`. Open the body with the bold one-line answer and leave `lede` out. For formatting (lime `###` sub-heads, `>` callout cards, quote cards, tables) follow "Post layout" in `src/content/posts/_README.md`.

Rules the run must hold, with no exceptions:
- **Every owner-page link in the queue item**, with its anchor text, exactly once in the body. Trailing slash on every internal URL. Link one or two other live posts where it genuinely helps (check `src/content/posts/`; never link an article that isn't published yet).
- **No placeholders in the file.** The skill's `[CLIENT DATA]`, `[INSERT ...]` and `⚠ Verify` markers are for humans; an unattended run resolves them. A third-party statistic stays only if you opened the source page and the number is on it; link the source inline. Otherwise cut the number or the sentence. A client claim stays only if it is in client context section 5.
- **Decide the article's mode first, and say which in the PR.** Not every article needs Divya's numbers (Divya, 9 Dec 2026).
  - *Experience-led*: built on her track record. Use proof from client context section 5, or a story-bank story in `reddit/story-bank.md` told without its unlisted numbers.
  - *Research-led*: a well-researched, theoretical piece built on named frameworks and thought leaders (for example April Dunford on positioning, Sean Ellis's PMF survey, Geoffrey Moore's chasm, Jobs to be Done, Gartner or Forrester buying research). Her own proof is optional here; her point of view is not, so the article still takes a clear stance in her voice.
  - Pick the mode that fits the topic. The queue's `angle` may name one; otherwise comparison, definition and framework topics usually suit research-led, and "how I'd do it" topics suit experience-led. Don't force a personal number into a piece that doesn't need one.
- **Quotes and frameworks must be real and sourced.** Quote a named person only if you opened the page where they said it, and copy the words exactly; link the source inline. Attribute frameworks to their originators. If you can't verify a quote, paraphrase the idea with attribution, or cut it.
- Never invent a client, a quote, a statistic or an anecdote. Never call her former employers "clients".
- No prices, no rates, no "B2B SaaS" in visible copy, "Head of Product Marketing" never "Head of PMM", no 7.35x, "12+ years" with sectors only in any experience line.
- Zero em and en dashes. The `.md` single-column format unless the article clearly needs cards (then `.mdx`, see `_README.md`).

## 5. Polish (skill: `growthpmm-seo-blog:on-page-optimize`)

Run on-page-optimize on the draft for the FAQ, internal linking and E-E-A-T passes only (the layout already emits Article, BreadcrumbList and FAQPage schema, so add no schema by hand). Then run the write-seo-blog skill's Expert Editor Pass. SEMrush isn't connected to this run: do the SWA readiness check instead (word count, average sentence length, keyword density at or under 2.5%, em dash count) and report it in the PR.

Finally read the whole draft once against Divya's anti-AI rules in the voice profile and client context section 8: no "it's not X, it's Y", no rule-of-three padding, no meta-commentary, no hedging openers, no "imagine a company that...", varied sentence length.

## 5b. Visuals (frozen templates in `content-templates/`)

Read `content-templates/README.md`. Never edit a template file; `npm run check:templates` must pass.

1. **Always** make the link image (`linkImage` in the spec) and set `image: "/og/<slug>.png"` in the post's frontmatter.
2. **Then take a call** on one LinkedIn visual, using the README's "Use it when" column: a carousel when the article has a framework, stages, steps or a comparison with 3 or more parts; otherwise a single image (quote or stat) if there's one strong line or one verified number; otherwise none.
3. **A document** only when the reader would reuse something (checklist, brief, scorecard, template). If you make one, link it once in the body as `/downloads/<slug>.pdf` with a plain line like "Download the checklist (PDF)".
4. Write `content-assets/<slug>/spec.json`, run `npm run render:visuals -- content-assets/<slug>/spec.json`, then open every PNG in `content-assets/<slug>/preview/` and the link image, and check nothing is cut off or shrunk to unreadable. Shorten the words if it is; never change the template.
5. Words on visuals follow every article rule (no dashes, no prices, sourced numbers only), and the render refuses the worst breaks.

## 6. Check, build, open the PR

1. `npm run check:posts -- src/content/posts/<slug>.md` must show 0 errors, and `npm run check:templates` must pass. Fix every error. Fix warnings unless there's a reason, and say the reason in the PR.
2. `PUBLIC_AUDIT_ENDPOINT=https://example.invalid npm run build` must pass, and `dist/<slug>/index.html` must exist.
3. In `content-plan/queue.json` set the article's status to `drafted` (the PR number goes in after step 5). Add a row to `content-plan/TEST-LOG.md`: date, the slug, its stage, what you expect it to do in 4 to 8 weeks (for example "page 2 for <keyword>", "cited for <prompt>", "first AI-assistant visit"), how you'll know, and result **open**.
4. Commit on a new branch (`claude/blog-<slug>`, or the branch the session is told to use), push, and open a PR against `main`:
   - Title: `Blog: <title without the final period>`
   - Body, in this order: the attribution lines the session requires; **This week's numbers** (the three lines from section 1b) and the article's stage; **Full article for approval** (the complete article exactly as it will appear: title, intro, every section and every FAQ, as readable text, not a diff. Divya, 9 Dec 2026: nothing goes live until she has read the exact text, and merging is her approval, so she must be able to approve from the PR description alone); **What to check** (any claim she should confirm, the external sources used with links, and anything cut for lack of a source); **Make it yours** (two or three specific questions where a story or number from her own work would make a section stronger, each naming the section); **Visuals** (which ones you made and why, with the link image and the first carousel slide or the single image embedded from the branch, and where the files are); **LinkedIn angles** (see step 7); **After you merge** (the steps below, verbatim); the SWA readiness numbers; the brief, inside a `<details>` block.
5. Put the PR number into the queue item's `pr`, commit and push again. Add `divyasadanandan09` as assignee, then request her review (two separate calls).

## 7. LinkedIn angles (no finished post)

Divya, 11 Dec 2026: she writes her own LinkedIn posts. Give her **three angles** from the article and let her choose; never write the finished post.

Read the voice profile's hook rules first. For each angle give:
- **The angle** in one line: the single argument this post would make, aimed at a founder who has never heard of her ("assume the reader has no context").
- **Hook option**: 4 to 8 words, first word never "I", takes a stance.
- **Three points** as short notes, not sentences, drawn from the article.
- **Visual**: which visual from step 5b fits this angle, or none.

Make the three angles genuinely different (for example: a contrarian claim, a mistake founders make, a before/after from the article), not three wordings of one idea. Number them 1 to 3 so she can reply "angle 2". Never post anything anywhere.

## 8. Refresh one live post (skill: `growthpmm-seo-blog:content-refresh`)

Once per run, after the new pieces (and even when no new piece was due), refresh one page already live in `src/content/posts/`, owner pages included.

**Pick it,** in this order:
1. A refresh candidate from section 1b (positions 8 to 20 with the most impressions, or 100+ impressions under 2% click rate).
2. Otherwise the first unticked entry under "Up next" in `content-plan/REFRESH.md`.
3. Otherwise the live page whose `modified` (or `published`, if it has no `modified`) is oldest, if that is more than 30 days ago.

Never refresh a page changed in the last 14 days, or one with an open PR. If nothing qualifies, skip this step and say so in the summary.

**Do it** with the content-refresh skill, under every rule in sections 4 and 5 (sourced numbers only, no prices or rates, zero dashes, client context section 5 for proof). Keep the slug, URL and owner-page links. Aim for what answer engines and founders look for: a sharper first sentence that can be lifted alone, one new sourced fact or approved proof point, a new or better FAQ, a link to any newer live post that fits. Bump `modified` to the run's date. Don't rewrite what works; change what the numbers or the REFRESH entry point at.

**Check and open the PR** exactly as section 6 (check:posts, build), on branch `claude/refresh-<slug>`, titled `Refresh: <title without the final period>`. Body: attribution lines; **This week's numbers**; **Why this page** (the reason it was picked); **What changed** (each changed section in full as it will read, not a diff); **What to check**; the "After you merge" block. Tick its entry in `REFRESH.md` if it came from there, and add a `TEST-LOG.md` row (expected effect, result open). Assign `divyasadanandan09`, then request her review. No LinkedIn angles for refreshes.

## 9. End of run

End with a short summary: the numbers (section 1b), each PR link with its stage or "refresh", and anything Divya should check.

## "After you merge" block (paste into every PR)

> **After you merge** (2 minutes, on publish day)
> 1. Wait about 2 minutes, then open `https://www.thegrowthpmm.com/<slug>/` to check it's live. *This confirms Cloudflare finished publishing.*
> 2. Go to search.google.com/search-console, signed in as divya@thegrowthpmm.com. *Search Console is where you ask Google to read a new page.*
> 3. Click the search bar at the very top ("Inspect any URL"), paste the address from step 1, press Enter, wait for the check to finish.
> 4. Click **Request indexing**, wait for "Indexing requested", click **Got it**. *This puts the article at the front of Google's queue instead of waiting weeks.*
> 5. Pick one of the three LinkedIn angles below and write the post in your own words for your Tuesday slot, then add the article link as the first comment. *LinkedIn sends you more visitors than Google today, and gives AI assistants a second place to find the article.*
