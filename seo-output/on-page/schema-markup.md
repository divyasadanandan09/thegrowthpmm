# Schema markup — Mode G

## What exists

`src/layouts/Layout.astro:37–53` emits a `@graph` with `Person` (Divya) and
`ProfessionalService` (The Growth PMM) on **every** page. `/faq` and `/fractional-head-of-pmm`
each add `FAQPage`, generated from the same array that renders the visible Q&As — so markup and
content can't drift. Keep that pattern.

## What's missing

| Type | Page | Why it matters |
|---|---|---|
| `Article` | both landing pages | Marks them as authored content with a date and an author. Without it they're untyped pages. |
| `datePublished` / `dateModified` | all | **The biggest gap.** AI engines discount undated content on fast-moving topics — which `/ai-product-marketing` absolutely is. |
| `BreadcrumbList` | both landing pages, `/faq` | Supplies hierarchy the link graph currently doesn't. |
| `Blog` + `ItemList` | `/blog` | Types the index as a blog rather than a page with cards. |
| `DefinedTerm` | `/fractional-head-of-pmm` | The page defines a category term. This makes the definition extractable. |

## 1. Article — for `/fractional-head-of-pmm`

Add to the frontmatter, then render alongside `faqSchema`:

```astro
const articleSchema = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: "The fractional Head of PMM, explained",
  description: "What the role is, the signs you need one, how it compares to a full-time hire, and what it costs.",
  author: {
    "@type": "Person",
    name: "Divya Sadanandan",
    jobTitle: "Fractional Head of Product Marketing",
    url: "https://www.thegrowthpmm.com/",
  },
  publisher: {
    "@type": "Organization",
    name: "The Growth PMM",
    logo: { "@type": "ImageObject", url: "https://www.thegrowthpmm.com/og-image.png" },
  },
  datePublished: "[FILL IN: original publish date, ISO 8601, e.g. 2026-08-05]",
  dateModified: "[FILL IN: today's date on each edit — automate from git if you can]",
  mainEntityOfPage: {
    "@type": "WebPage",
    "@id": "https://www.thegrowthpmm.com/fractional-head-of-pmm/",
  },
  about: { "@type": "Thing", name: "Fractional product marketing" },
};
```

Then: `<script type="application/ld+json" set:html={JSON.stringify(articleSchema)} />`

**Automate `dateModified`.** Hand-maintained dates go stale and a stale `dateModified` is worse
than none — it tells engines the page is older than it is. Derive it from the file's git commit
date at build time.

## 2. Article — for `/ai-product-marketing`

Identical shape. Change `headline` to "AI product marketing, minus the hype", `description` to
the page's own, and `about` to `{"@type": "Thing", name: "AI in product marketing"}`.

This page needs `dateModified` more than any other on the site. A 2026 AI article with no date
is treated as possibly-ancient, and the topic turns over every few months.

## 3. BreadcrumbList — both landing pages

```astro
const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: "https://www.thegrowthpmm.com/" },
    { "@type": "ListItem", position: 2, name: "Blog", item: "https://www.thegrowthpmm.com/blog/" },
    { "@type": "ListItem", position: 3, name: "The fractional Head of PMM, explained" },
  ],
};
```

Position 3 takes no `item` — it's the current page. Enables breadcrumb rich results and gives
engines the hierarchy your internal links don't.

## 4. DefinedTerm — `/fractional-head-of-pmm`

The page opens by defining the category. Make that machine-readable:

```astro
const definedTermSchema = {
  "@context": "https://schema.org",
  "@type": "DefinedTerm",
  name: "Fractional Head of Product Marketing",
  description: "A senior product marketing leader who owns positioning, messaging, launches and go-to-market on a part-time, embedded basis — without the cost or commitment of a full-time executive hire.",
  inDefinedTermSet: {
    "@type": "DefinedTermSet",
    name: "Product marketing roles",
  },
};
```

That `description` is 2 sentences, self-contained, and lifts cleanly into an AI answer. That is
the point of it.

## 5. Blog + ItemList — `/blog`

```astro
const blogSchema = {
  "@context": "https://schema.org",
  "@type": "Blog",
  name: "The Growth PMM Blog",
  description: "Notes on product marketing, positioning, GTM, and AI PMM for post-PMF startups.",
  url: "https://www.thegrowthpmm.com/blog/",
  author: { "@type": "Person", name: "Divya Sadanandan" },
  blogPost: posts.map((p, i) => ({
    "@type": "BlogPosting",
    headline: p.title,
    description: p.excerpt,
    url: `https://www.thegrowthpmm.com${p.href}/`,
    position: i + 1,
  })),
};
```

Built from the existing `posts` array, so it stays in sync automatically — same discipline as
`faqSchema`.

## Validation

After adding these, run both pages through the Rich Results Test and the Schema.org validator.
Two things to watch:

- **Don't double up.** `Layout.astro` already emits `Person`. Don't add a second standalone
  `Person` — reference it from `Article.author` as shown.
- **`FAQPage` + `Article` on one page is fine** and common. They describe different things.
