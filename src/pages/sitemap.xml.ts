import type { APIRoute } from "astro";
import { getBlogPosts, getPosts, isoDate } from "../lib/posts";
import { getTeardowns } from "../lib/teardowns";

// Built at deploy time. Posts come from the collection, so publishing one adds
// it here with no extra edit. Hand-built pages are listed below: add one when
// you add a page under src/pages/ that is not a post.
//
// URLs end in a trailing slash. Astro builds each page as a directory and
// Cloudflare 308-redirects the slashless form, so /faq would send Search
// Console to a redirect instead of the page. The canonical tags agree.
//
// lastmod for hand-built pages is hand-maintained for the same reason post
// dates are: a shallow clone makes git and file dates report the deploy.
const SITE = "https://www.thegrowthpmm.com";

const PAGES = [
  { path: "/", lastmod: "2026-08-04", changefreq: "monthly", priority: "1.0" },
  { path: "/faq/", lastmod: "2026-08-04", changefreq: "monthly", priority: "0.8" },
  { path: "/growth-audit/", lastmod: "2026-12-08", changefreq: "monthly", priority: "0.8" },
  { path: "/tools/messaging-score/", lastmod: "2026-12-07", changefreq: "monthly", priority: "0.7" },
  { path: "/tools/ai-visibility/", lastmod: "2026-12-07", changefreq: "monthly", priority: "0.7" },
];

export const GET: APIRoute = async () => {
  const posts = await getPosts();
  const newest = (await getBlogPosts())[0];
  const teardowns = await getTeardowns();
  const entries = [
    ...PAGES,
    ...posts.map((p) => ({
      path: `/${p.id}/`,
      lastmod: isoDate(p.data.modified ?? p.data.published),
      changefreq: "monthly",
      priority: "0.8",
    })),
    ...teardowns.map((t) => ({
      path: `/teardowns/${t.id}/`,
      lastmod: isoDate(t.data.modified ?? t.data.published),
      changefreq: "monthly",
      priority: "0.6",
    })),
    ...(teardowns.length
      ? [{ path: "/teardowns/", lastmod: isoDate(teardowns[0].data.modified ?? teardowns[0].data.published), changefreq: "weekly", priority: "0.6" }]
      : []),
    {
      path: "/blog/",
      lastmod: newest ? isoDate(newest.data.modified ?? newest.data.published) : "2026-08-04",
      changefreq: "weekly",
      priority: "0.7",
    },
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map(
    (e) => `  <url>
    <loc>${SITE}${e.path}</loc>
    <lastmod>${e.lastmod}</lastmod>
    <changefreq>${e.changefreq}</changefreq>
    <priority>${e.priority}</priority>
  </url>`
  )
  .join("\n")}
</urlset>
`;
  return new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
};
