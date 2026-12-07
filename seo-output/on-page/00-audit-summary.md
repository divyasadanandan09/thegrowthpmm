# On-page audit — thegrowthpmm.com

Audited from source in `/Users/divyaabhilash/AI_Projects/thegrowthpmm/src`, not from the live
site. Five pages: `/`, `/fractional-head-of-pmm`, `/ai-product-marketing`, `/faq`, `/blog`.

## The finding that outranks everything else

**Your two best SEO pages are nearly orphaned.**

`/fractional-head-of-pmm` and `/ai-product-marketing` are the only pages on the site built to
rank. They are linked from **exactly one place on the entire site**: the `posts` array in
`blog.astro`. The homepage links to `/blog` and `/faq` and nothing else.

```
/  ──▶ /blog ──▶ /fractional-head-of-pmm
   └─▶ /faq     └▶ /ai-product-marketing
```

So your category page sits two clicks from the homepage, behind an index page, with one inbound
link and no anchor text worth anything (the anchor is the post title inside a card). Meanwhile
the homepage — the page with all the authority — passes none of it to either.

Nothing else in this audit will matter as much as fixing that. It is roughly fifteen minutes
of work. See `internal-linking.md`.

## Everything else, ranked

| # | Finding | Pages | Effort | Impact |
|---|---|---|---|---|
| 1 | Landing pages near-orphaned | `/`, both landing pages | 15 min | **Very high** |
| 2 | No `Article` schema on content pages — only global `Person` + `ProfessionalService` | both landing pages | 20 min | High |
| 3 | No `datePublished` / `dateModified` anywhere — AI engines discount undated content | all | 20 min | High |
| 4 | No `BreadcrumbList` — no hierarchy signal | all | 15 min | Med |
| 5 | Zero outbound citations to authoritative sources | all | 1 hr | High (E-E-A-T) |
| 6 | The $500 price conflicts with a category that anchors $4k–$15k | `/faq`, `/fractional-head-of-pmm` | decision | **High** |
| 7 | H2s are statements, not questions — weaker voice/AI match | both landing pages | 30 min | Med |
| 8 | `/blog` has no `Blog`/`ItemList` schema | `/blog` | 10 min | Low |
| 9 | Receipts are strong but unattributed to a verifiable source | `/fractional-head-of-pmm` | — | Med |

## What is already good — don't touch it

- Global `Person` + `ProfessionalService` JSON-LD in `Layout.astro`, on every page. Most
  consultants don't have this.
- `FAQPage` schema on both `/faq` and `/fractional-head-of-pmm`, generated from the same array
  that renders the content, so they can't drift apart. That's the right pattern.
- Canonicals, OG and Twitter tags, complete and per-page.
- The copy itself. "Full-time seniority, on the problem in front of you, without the full-time
  bet" is better than anything on the competitor pages I reviewed. The problem is distribution
  and markup, not writing.
