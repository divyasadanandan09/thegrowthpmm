import type { APIRoute } from "astro";
import { getBlogPosts, postHref } from "../lib/posts";

// RSS feed of blog posts (2026-12-16). Feed readers, and the crawlers that
// look for a feed, pick up new posts from here without waiting for the
// sitemap. Built from the same collection as /blog/, newest first.
const SITE = "https://www.thegrowthpmm.com";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const GET: APIRoute = async () => {
  const posts = await getBlogPosts();
  const items = posts
    .map((p) => {
      const url = `${SITE}${postHref(p)}`;
      return `    <item>
      <title>${esc(p.data.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <description>${esc(p.data.excerpt)}</description>
      <pubDate>${p.data.published.toUTCString()}</pubDate>
      <dc:creator>Divya Sadanandan</dc:creator>
    </item>`;
    })
    .join("\n");
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>The Growth PMM Blog</title>
    <link>${SITE}/blog/</link>
    <atom:link href="${SITE}/rss.xml" rel="self" type="application/rss+xml" />
    <description>Product marketing, positioning and GTM for post-PMF startups, by Divya Sadanandan.</description>
    <language>en</language>
${posts[0] ? `    <lastBuildDate>${(posts[0].data.modified ?? posts[0].data.published).toUTCString()}</lastBuildDate>\n` : ""}${items}
  </channel>
</rss>
`;
  return new Response(body, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
};
