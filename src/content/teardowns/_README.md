# Writing a homepage teardown

(Files starting with `_` are ignored, so this one never publishes.)

Each file here is one teardown, served at `/teardowns/<file name>/`. `plum.md` is the worked example: copy it, rename it to the company's slug, and replace every field. The `/teardowns/` index, the sitemap and the JSON-LD (Article about the company, BreadcrumbList, FAQPage if `faqs` is set) update themselves.

Publish gradually: two or three a week at most. Each one has to stand on its own as a useful read for that company's founder.

## How to produce one

1. Run the `hero-message-house-v2` skill on the company's homepage. Its output maps onto this file almost one to one: Verdict, Biggest fix, Hook (and alternate), the hero verbatim, the layer scorecard, three hero options with the recommended one, and the message house.
2. Put the structured parts in frontmatter (fields below). Put the reasoning in the body, always these three sections in this order: "What's working", "Where it could land harder", "The message house, rebuilt". The page adds "My prediction" and "My assumptions" from frontmatter after the three heroes.
3. Run `npm run check:posts` (it checks teardowns too) and `npm run build`.
4. Open the live homepage once more and check every quoted line against it, character for character, before merging.

## Voice

The reader is a prospect, not the company. Write as Divya giving her point of view on the company, in the third person ("Plum's strongest line", never "your strongest line"). Frame judgements as opinion ("in my read", "I'd"). Respectful throughout: credit what works first, never dismissive, no put-downs. The framework is always called the Story That Sells Scorecard, and ratings are Strong, Room to grow or Not yet.

## Which companies

Aim for about 60% US and European companies and 40% Indian ones, all post-PMF (funded or with paying customers).

## Rules for writing about a real company

These pages name real companies that did not ask to be reviewed. They are read by those founders, so they have to be fair enough that the founder would forward it to their team.

- **Quote, never paraphrase, the "before".** A founder who reads a headline they never wrote stops trusting the rest. Set `captured` to the day you read it; the page prints it.
- **Only claim what their public page or public record shows.** The customer moment is always labelled a hypothesis, and anything invented for illustration says "(Illustrative.)".
- **Name competitors, but only quote a competitor's headline if you fetched it the same day.**
- **No embarrassing on-page errors in public** (template leftovers, broken pricing, typos). Those are private openers for a DM, never page content.
- **Credit what works.** Every teardown says what the page gets right, usually the proof, before what to change.
- **Respect a takedown request.** The fairness note on every page invites the founder to email. If they ask, fix it or set `draft: true` the same day.
- **Pick companies that could buy.** Post-PMF startups, funded or with paying customers. Not student projects or hobby sites.
- House rules still apply: zero em dashes, no prices, "Fractional Head of Product Marketing", audience "post-PMF startups".

## Frontmatter

```yaml
---
company: "Plum"
url: "https://www.plumhq.com/"      # the exact page you read
sector: "Healthtech"                # sticky tag on the index card
captured: 2026-12-10                # day the hero was read (printed on the page)
published: 2026-12-10
title: "Plum's homepage, torn down."
seoTitle: "Plum homepage messaging teardown | The Growth PMM"
description: "Meta description, about 150 characters."
excerpt: "One or two sentences for the index card."
lede: "The hero paragraph under the H1."
verdict: "One sentence, third person: what holds the hero back."
biggestFix: "One sentence."
hook: "The tension-led line."
hookAlt: "An alternate from a different hook pattern."   # optional
before:                     # VERBATIM from their page
  eyebrow: "..."            # optional
  h1: "..."
  subhead: "..."            # optional
  cta: "..."                # optional
  proof: ["above-the-fold proof, one item each"]
scorecard:                  # rating is Strong, Room to grow or Not yet
  - { layer: "Moment", rating: "Not yet", note: "One line." }
  # Cost, One-liner, Pillars, Proof
options:                    # exactly three; mark one recommended
  - { angle: "Moment-led", headline: "...", subhead: "...", cta: "..." }
  - { angle: "Hook-led", headline: "...", subhead: "...", cta: "...", recommended: true }
  - { angle: "Proof-led", headline: "...", subhead: "...", cta: "..." }
prediction: "What I'd expect to change if they made the move."
assumptions: ["What I could be wrong about, and the question that settles it."]
faqs:                       # optional
  - { q: "...", a: "..." }
draft: false
---
```
