# Client context used for this run

No `client-context.md` existed in the repo — only the plugin's blank template. Rather than block,
I built this from the live site, the repo, and decisions made in earlier sessions. **Review it.**
Anything wrong here propagates into every file in this folder.

| Field | Value |
|---|---|
| Client | The Growth PMM — Divya Sadanandan |
| Category | Fractional Head of Product Marketing |
| Primary persona | Founder/CEO, B2B SaaS, post-PMF, seed–Series A, 10–60 people, growth has flattened |
| Secondary persona | Head of Growth / VP Marketing with no senior PMM in the building |
| Core promise | "I make growth repeatable for startups past product-market fit." |
| Competitive alternatives | Full-time senior PMM hire · PMM agency · generalist marketing consultant · fractional CMO · founder keeps doing it |
| Geography | Based in India; serves IN / AE / EU / US |
| Terminology to use | post-PMF · fractional Head of PMM · where growth is breaking · repeatable · Growth Audit · senior thinking now · I do the work myself |
| Terminology to avoid | growth hacking · thought leadership · synergy · "unlock" · rocket emoji register |
| Existing pages | `/` · `/blog` · `/fractional-head-of-pmm` · `/ai-product-marketing` · `/faq` |

## Two things that materially affect the keyword strategy

**1. The price gap.** `/faq` says *"Most engagements start around $500."* Every market source
I checked puts fractional PMM retainers at **$4,000–$15,000/month**. That is a 10–30x gap.
This is not an SEO problem but it poisons SEO results: `fractional product marketing cost` is one
of the highest-intent terms in the set, and ranking for it with a $500 anchor recruits
price-shoppers while telling post-PMF founders you are junior. Resolve the number before
building content that ranks for cost queries.

**2. The blog is hand-built, not a pipeline.** `/blog` is a hardcoded array in `blog.astro`,
and each "post" is a bespoke ~160-line `.astro` file with inline styles
(`fractional-head-of-pmm.astro`, `ai-product-marketing.astro`). Publishing post #3 means
copying 160 lines of markup and hand-editing an array. That does not survive a weekly cadence.
Convert to an Astro content collection with Markdown before the calendar starts, or the
calendar will quietly die at post 5.
