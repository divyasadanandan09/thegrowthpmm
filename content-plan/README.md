# Blog automation

The 60-day content plan runs itself, with Divya approving each article.

- `queue.json`: the articles, their keywords, owner-page links and draft dates. Change this to reorder, retitle or skip.
- `RUNBOOK.md`: exactly what the weekly run does, step by step. Change this to change how articles are written.
- `../clients/the-growth-pmm/`: client context and voice profile the Growth PMM skills read.
- `../scripts/check-posts.mjs` (`npm run check:posts`): the house-rule checker every post must pass.

Every Monday morning a scheduled Claude task drafts the next article, checks and builds it, and opens a pull request assigned to Divya with a LinkedIn post and the Search Console steps. Merging the PR publishes the article.
