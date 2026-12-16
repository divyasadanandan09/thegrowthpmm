# Writing a post

(Files starting with `_` are ignored by the collection, so this one never publishes.)

1. Add `src/content/posts/<slug>.md`. The file name is the URL: `growth-stalled-after-pmf.md` is served at `/growth-stalled-after-pmf/`. Posts live at the site root, not under `/blog/`.
2. Fill in the frontmatter (below). The build fails with a clear message if a required field is missing or a date is malformed.
3. Write the body in Markdown. That's it: the `/blog` index, the sitemap and the JSON-LD (Article, BreadcrumbList, and FAQPage if `faqs` is set) all update themselves.

Set `draft: true` to keep a post out of the build entirely while you work on it.

## Frontmatter

```yaml
---
title: "The headline, with a period."        # H1 and blog card title
seoTitle: "Search title | The Growth PMM"    # browser tab / search result
description: "Meta description, ~150 chars."
excerpt: "One or two sentences for the blog card."
tag: "Positioning"                           # sticky tag on the card
lede: "Optional. Hero paragraph under the H1. Leave it out when the body opens with the bold one-line answer."
published: 2026-12-14                        # YYYY-MM-DD, newest sorts first
# Optional
modified: 2026-12-20        # bump when the copy changes (dates are hand-kept on purpose)
headline: "Schema headline" # defaults to title without its final period
about: "Topic for the Article schema"
back: blog                  # or home: where the hero's back link goes
faqKicker: "straight answers"
faqTitle: "Questions founders ask."
faqs:
  - q: "Question?"
    a: "Answer, plain text."
closing:                    # the dark CTA band; every field optional
  kicker: "let's find the constraint"
  heading: "Question that sets up the call?"
  body: "A 20-minute call, no pitch. ..."
  links:
    - { href: "/", label: "See the full offer" }
image: "/og/<slug>.png"     # link preview card, rendered from content-templates/ (npm run render:visuals)
definedTerm:                # only when the opening paragraph defines a term
  name: "Term"
  description: "Same wording as the opening definition."
  set: "Product marketing roles"
draft: false
---
```

## .md or .mdx

A `.md` post renders as one readable column: `##` headings, lists, quotes, links.

Rename it `.mdx` to get the banded layout the pillar pages use. These components are available with no import:

```mdx
<Section kicker="the short version" title="What it actually is.">

Paragraphs in Markdown, blank lines around them.

<Punch>The bold closing line, kept on one line.</Punch>

</Section>

<Section bg="cream" wide kicker="how you know" title="The signs.">

Lead-in paragraph above the cards.

<Cards>
  <Card icon="trend" title="Card title">Description on the same line.</Card>
</Cards>

</Section>

<Receipts claim="The bold proof sentence.">Smaller supporting note, on one line.</Receipts>
<!-- Renders as a dark "proof of work" card: lime handwritten note, white claim, round lime rubber stamp ("real work · real numbers"). -->
```

`bg` is `canvas` (default), `cream` or `blue-tint`. Card icons: trend, question, launch, network, search, pen, refresh, layers (add more in `src/components/post/Card.astro`, monoline SVG only).

House rules still apply: zero em dashes, `$` for revenue metrics, prices only from `src/content/pricing.json`, and any proof number must be one the homepage can source.

## Post layout (2026-12-16)

The hero shows the title, then a byline: Divya's photo and name, the `published` date (plus `modified` when it differs) and a reading time worked out from the body. There is no handwritten kicker on blog posts any more. Service pages (`type: page`) still take `kicker`.

In a plain `.md` post:

- The first paragraph is the lead. Open with the bold one-line answer and it renders larger.
- `### Heading` gets the lime marker. Use it for scannable sub-heads such as "You probably need a fractional PMM first if".
- A Markdown table renders as a card with a dark header row and a bold first column.
- `> text` renders as a white callout card. Good for a key test, a definition or the line to read twice.
- A quote card is raw HTML:

```html
<figure class="post-quote">
<blockquote><p>The line.</p></blockquote>
<figcaption>Name, <a href="https://source">Source</a></figcaption>
</figure>
```

Leave out `<figcaption>` for a pull quote from the post itself.
