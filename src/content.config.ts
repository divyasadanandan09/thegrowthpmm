import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

// Blog posts and pillar pages. One file per post in src/content/posts/, named
// for its URL: growth-stalled-after-pmf.md is served at /growth-stalled-after-pmf/.
// Every post lives at the site root, not under /blog/, because the two pillars
// that predate this collection already ranked at root URLs and the SEO plan
// links to the rest the same way. src/pages/[slug].astro renders them, the
// /blog index lists them, and the sitemap includes them. Adding a file is the
// whole job.
//
// .md gets a single readable column. .mdx can also use the Section, Cards,
// Card, Receipts and Punch components (no import needed) for the banded
// layout the pillars use. See src/content/posts/README.md.
// The closing band when a post sets none, or leaves fields out.
const CLOSING = {
  kicker: "let's find the constraint",
  heading: "Want help finding what's capping your growth?",
  body: "A 20-minute call, no pitch. Tell me what's stalled and you'll leave with a clear first move.",
  links: [{ href: "/", label: "See the full offer" }],
};

const posts = defineCollection({
  loader: glob({ base: "./src/content/posts", pattern: "**/[^_]*.{md,mdx}" }),
  schema: z.object({
    // H1 and blog card title. House style ends it with a period.
    title: z.string(),
    // Article headline and breadcrumb name. Defaults to title without its period.
    headline: z.string().optional(),
    // The browser-tab <title>.
    seoTitle: z.string(),
    // Meta description.
    description: z.string(),
    // Blog card blurb and the Article schema description.
    excerpt: z.string(),
    // Sticky tag on the blog card, e.g. "Fractional PMM".
    tag: z.string(),
    // Handwritten Caveat line above the H1. Shown on service pages (type
    // "page") only: blog posts dropped it (Divya, 2026-12-16, "header is too
    // loaded"), so a post can leave it out.
    kicker: z.string().optional(),
    // Hero paragraph under the H1. Leave it out when the body opens with the
    // bold one-line answer, which already does this job.
    lede: z.string().optional(),
    // DATES ARE HAND-MAINTAINED, YYYY-MM-DD. Cloudflare builds from a shallow
    // clone, so git dates and file mtimes would both report the deploy, making
    // every page look freshly edited. Bump `modified` when the copy changes.
    published: z.coerce.date(),
    modified: z.coerce.date().optional(),
    // Article schema `about`.
    about: z.string().optional(),
    // Where the hero's back link points.
    back: z.enum(["blog", "home"]).default("blog"),
    // Rendered as the accordion and emitted as FAQPage JSON-LD.
    faqs: z.array(z.object({ q: z.string(), a: z.string() })).optional(),
    faqKicker: z.string().default("straight answers"),
    faqTitle: z.string().default("Questions founders ask."),
    closing: z
      .object({
        kicker: z.string().default(CLOSING.kicker),
        heading: z.string().default(CLOSING.heading),
        body: z.string().default(CLOSING.body),
        links: z.array(z.object({ href: z.string(), label: z.string() })).default(CLOSING.links),
      })
      // A full object, not {}: Zod 4 does not run inner defaults on a default.
      .default(CLOSING),
    // For pages whose first paragraph defines a category term.
    definedTerm: z
      .object({
        name: z.string(),
        description: z.string(),
        set: z.string(),
        alternateName: z.array(z.string()).default([]),
      })
      .optional(),
    // "page" is a service page that uses the post layout: served at the root
    // and in the sitemap like a post, but kept off the /blog index, with no
    // Article schema and a Home > page breadcrumb instead of Home > Blog > page.
    type: z.enum(["post", "page"]).default("post"),
    // Emits Service JSON-LD, provided by The Growth PMM. alternateName carries
    // the synonyms buyers search for, so one page can own all of them.
    service: z
      .object({
        name: z.string(),
        alternateName: z.array(z.string()).default([]),
        serviceType: z.string(),
        description: z.string(),
        offers: z.array(z.object({ price: z.string(), priceCurrency: z.string() })).default([]),
      })
      .optional(),
    // Link preview image, a site path like /og/<slug>.png. Rendered from the
    // frozen template in content-templates/ (node content-templates/render.mjs).
    image: z.string().regex(/^\/og\/[a-z0-9-]+\.png$/).optional(),
    // Drafts build nowhere: no page, no blog card, no sitemap entry.
    draft: z.boolean().default(false),
  }),
});

// Homepage messaging teardowns, served at /teardowns/<file name>/. One file
// per company. The structured parts (their hero quoted verbatim, my rewrite of
// it, the layer scorecard) live in frontmatter so every
// teardown renders the same way; the body carries the reasoning. Rules for
// writing about a real company (quote, never paraphrase; date the capture;
// no private errors in public) are in src/content/teardowns/_README.md.
// Gentle on purpose: these pages are an outside point of view, never a put-down.
const rating = z.enum(["Strong", "Room to grow", "Not yet"]);
const teardowns = defineCollection({
  loader: glob({ base: "./src/content/teardowns", pattern: "**/[^_]*.{md,mdx}" }),
  schema: z.object({
    company: z.string(),
    // The page that was torn down, exactly as captured.
    url: z.string().url(),
    // e.g. "Healthtech", "Fintech". Shown as the sticky tag.
    sector: z.string(),
    // The day the hero was read. Pages change, so this is printed on the page.
    captured: z.coerce.date(),
    published: z.coerce.date(),
    modified: z.coerce.date().optional(),
    // H1, e.g. "Plum's homepage, torn down."
    title: z.string(),
    seoTitle: z.string(),
    description: z.string(),
    excerpt: z.string(),
    kicker: z.string().default("homepage teardown"),
    lede: z.string(),
    // "My take" and "The one change I'd make" in the hero. Third person about
    // the company: the reader is a prospect, not the company.
    verdict: z.string(),
    biggestFix: z.string(),
    // Their hero, quoted verbatim. Never paraphrase: a founder who reads a
    // headline they never wrote stops trusting the rest.
    before: z.object({
      eyebrow: z.string().optional(),
      h1: z.string(),
      subhead: z.string().optional(),
      cta: z.string().optional(),
      proof: z.array(z.string()).default([]),
    }),
    // Story That Sells Scorecard layers: Moment, Cost, One-liner, Pillars, Proof.
    scorecard: z.array(z.object({ layer: z.string(), rating, note: z.string() })),
    // My rewrite, shown beside `before` as the "after" hero. One hero only:
    // the recommended one. Proof chips are what I'd move above the fold.
    after: z.object({
      headline: z.string(),
      subhead: z.string(),
      cta: z.string(),
      proof: z.array(z.string()).default([]),
    }),
    // Closing sections. Prediction: what I
    // expect would change if the company made the move. Assumptions: what I
    // could be wrong about, and the question that would settle it.
    prediction: z.string(),
    assumptions: z.array(z.string()).min(1),
    faqs: z.array(z.object({ q: z.string(), a: z.string() })).optional(),
    image: z.string().regex(/^\/og\/[a-z0-9-]+\.png$/).optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { posts, teardowns };
