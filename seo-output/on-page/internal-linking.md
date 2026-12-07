# Internal linking — Mode F

## Orphan risk: CONFIRMED, severe

| Page | Inbound internal links | Status |
|---|---|---|
| `/` | 11 (every logo + "back to home") | Healthy |
| `/blog` | 2 | Thin |
| `/faq` | 1 | Thin |
| `/fractional-head-of-pmm` | **1** (blog index card) | **Near-orphan** |
| `/ai-product-marketing` | **1** (blog index card) | **Near-orphan** |

Both landing pages are in `public/sitemap.xml`, so they are crawlable. But crawlable is not the
same as weighted — a page with one inbound link from a secondary index page receives almost no
internal authority, and AI engines use link context heavily to decide what a page is *about*.
Right now the only context either page has is a card title inside a list of two.

## The minimum fix (15 minutes, do this first)

Add a nav or a "Start here" block to the homepage linking both pages with real anchor text.
The homepage already has a footer link row at `src/pages/index.astro:503`:

```astro
<a href="/blog">Blog</a>
<a href="/faq">FAQ</a>
```

Extend it, and separately add contextual links in the body where the topic already comes up:

| From | To | Anchor text | Type | Priority |
|---|---|---|---|---|
| `/` hero or POV section | `/fractional-head-of-pmm` | "what a fractional Head of PMM actually does" | Inbound | **P0** |
| `/` services/tiers section | `/fractional-head-of-pmm` | "how a fractional engagement works" | Inbound | **P0** |
| `/` POV section | `/ai-product-marketing` | "how I use AI in product marketing" | Inbound | **P0** |
| `/` footer | both | "Fractional Head of PMM" · "AI product marketing" | Inbound | P0 |
| `/faq` — "Why not just hire a full-time PMM?" | `/fractional-head-of-pmm` | "the full comparison of fractional and full-time" | Inbound | P1 |
| `/faq` — "What's the free Growth Audit, really?" | `/` (audit anchor) | "the Growth Audit" | Inbound | P1 |
| `/fractional-head-of-pmm` — comparison section | `/faq` | "the questions founders actually ask" | Outbound | P1 |
| `/fractional-head-of-pmm` — receipts | `/` | "the work behind those numbers" | Outbound | P2 |
| `/ai-product-marketing` — workflows | `/fractional-head-of-pmm` | "what a fractional Head of PMM does" | Outbound | P1 |
| `/fractional-head-of-pmm` — intro | `/ai-product-marketing` | "AI-native product marketing" | Outbound | P2 |
| `/blog` | `/faq` | "straight answers on how this works" | Outbound | P2 |

**Rule: never use the page title as anchor text twice.** Vary it — "fractional Head of PMM",
"what the role actually is", "fractional vs full-time". Repeated identical anchors read as
templated and give engines one signal instead of three.

## Cluster placement

| Page | Role |
|---|---|
| `/` | Hub — holds the authority, currently hoards it |
| `/fractional-head-of-pmm` | **Pillar 1** — the category page |
| `/ai-product-marketing` | **Pillar 4** — the differentiator page |
| `/faq` | Support — should feed every pillar |
| `/blog` | Index — routes, doesn't rank |

New pages from `topical-authority-map.md` slot under these pillars. The linking discipline has
to start now, with five pages — retrofitting it at twenty-five is how blogs become link soup.

## Outbound external links — currently zero

Both landing pages cite nothing. For E-E-A-T and for AI attribution, each pillar should carry
2–3 outbound links to sources you genuinely used. Linking out to a named source is not a leak;
it is the signal that you are describing a real field rather than talking to yourself.
