# Blog automation

The 60-day content plan runs itself, with Divya approving each article.

- `queue.json`: the articles, their keywords, owner-page links and draft dates. Change this to reorder, retitle or skip.
- `RUNBOOK.md`: exactly what the weekly run does, step by step. Change this to change how articles are written.
- `RESEARCH.md`: what the monthly research run does (find founder questions, add and reorder articles in `queue.json`), plus a log of each month's findings.
- `../clients/the-growth-pmm/`: client context and voice profile the Growth PMM skills read.
- `../content-templates/`: the frozen visual templates (link image, LinkedIn carousel or image, downloadable document) and when to use each.
- `../scripts/check-posts.mjs` (`npm run check:posts`): the house-rule checker every post must pass.

Every Monday morning a scheduled Claude task drafts the next article, checks and builds it, and opens a pull request assigned to Divya with three LinkedIn angles to choose from and the Search Console steps. Merging the PR publishes the article.

## The weekly scheduled task

Set up once at claude.ai/code/routines (New task). Name: `Weekly blog draft`. Repository: `divyasadanandan09/thegrowthpmm`. Environment: Default. Trigger: Schedule, weekly, Monday, 10:13 AM. Connectors: remove all (it only needs GitHub). Instructions:

```text
Weekly blog draft for thegrowthpmm.com (repo divyasadanandan09/thegrowthpmm), part of Divya Sadanandan's 60-day content plan.

1. Fetch the latest main. If content-plan/RUNBOOK.md does not exist on main, stop and say the blog automation PR (#14) hasn't been merged yet.
2. Otherwise follow content-plan/RUNBOOK.md on main exactly, step by step. It picks the articles due from content-plan/queue.json (at most 2), drafts each with the growthpmm-seo-blog skills (content-brief, write-seo-blog, on-page-optimize) plus three LinkedIn angles for Divya to choose from, checks it with npm run check:posts, builds it, and opens one pull request per article against main, assigned to divyasadanandan09.
3. Never merge a pull request, never push to main, and never post or publish anything outside the repository. Divya publishes an article by merging its PR herself.
4. If nothing is due this week, open no PR and end with a one-line summary saying so. Otherwise end with a short summary listing each PR link and anything Divya should check.
```

## The monthly research task

Set up once at claude.ai/code/routines (New task), after the weekly task. Name: `Monthly blog research`. Repository: `divyasadanandan09/thegrowthpmm`. Environment: Default. Trigger: Schedule, monthly, on day 1, 9:13 AM India time (you merge its PR before the next Monday draft, which then follows the new order). Connectors: remove all except vidIQ (optional: YouTube search-demand data; the run works without it). Instructions:

```text
Monthly blog research for thegrowthpmm.com (repo divyasadanandan09/thegrowthpmm), for Divya Sadanandan's blog calendar.

1. Fetch the latest main. If content-plan/RESEARCH.md does not exist on main, stop and say the research PR hasn't been merged yet.
2. Otherwise follow content-plan/RESEARCH.md on main exactly, step by step. It researches the questions post-PMF founders are asking about positioning, messaging and scaling, adds up to 8 articles to content-plan/queue.json, re-orders the planned ones, and opens one pull request against main, assigned to divyasadanandan09.
3. Never merge a pull request, never push to main, and never post or publish anything outside the repository. Divya accepts the new calendar by merging the PR herself.
4. End with a short summary: the PR link, the top themes, and what moved.
```
