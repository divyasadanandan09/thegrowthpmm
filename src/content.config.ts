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
    // Handwritten Caveat line above the H1.
    kicker: z.string(),
    // Hero paragraph under the H1.
    lede: z.string(),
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

export const collections = { posts };
