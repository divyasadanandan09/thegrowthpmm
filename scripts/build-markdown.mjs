// Markdown copies of every built page, for agents that ask for Markdown
// (Accept: text/markdown). Added 26 Dec 2026 for Cloudflare's Agent Readiness
// score. Runs after `astro build`: each dist/**/index.html gets an index.md next
// to it, and functions/_middleware.js serves that file when an agent asks.
//
// Only the page's <main> is converted, so nav, footer, scripts and the cookie
// banner stay out. A small front matter block carries the title, URL and
// description so the Markdown stands on its own.
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { NodeHtmlMarkdown } from "node-html-markdown";

const DIST = process.argv[2] ?? "dist";
const SITE = "https://www.thegrowthpmm.com";
const nhm = new NodeHtmlMarkdown({ ignore: ["script", "style", "noscript", "svg", "template", "button"], maxConsecutiveNewlines: 2 });

async function* htmlFiles(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* htmlFiles(p);
    else if (e.name.endsWith(".html")) yield p;
  }
}

const pick = (html, re) => (html.match(re)?.[1] ?? "").trim();
const decode = (s) =>
  s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const yaml = (s) => JSON.stringify(decode(s));

let count = 0;
for await (const file of htmlFiles(DIST)) {
  const html = await readFile(file, "utf8");
  if (/<meta[^>]+name="robots"[^>]+noindex/i.test(html)) continue; // private pages stay HTML-only
  const body = pick(html, /<main[^>]*>([\s\S]*?)<\/main>/i) || pick(html, /<body[^>]*>([\s\S]*?)<\/body>/i);
  if (!body) continue;
  const rel = relative(DIST, file).split(sep).join("/");
  const path = "/" + rel.replace(/(^|\/)index\.html$/, "$1").replace(/\.html$/, "");
  const title = pick(html, /<title>([\s\S]*?)<\/title>/i);
  const description = pick(html, /<meta\s+name="description"\s+content="([^"]*)"/i);
  const md = [
    "---",
    `title: ${yaml(title)}`,
    `url: ${SITE}${path}`,
    description ? `description: ${yaml(description)}` : null,
    "---",
    "",
    nhm
      .translate(body)
      .replace(/^!\[\]\([^)]*\)[ \t]*$/gm, "") // decorative images (empty alt), e.g. the marquee's duplicate logos
      .replace(/\n{3,}/g, "\n\n")
      .trim(),
    "",
  ]
    .filter((l) => l !== null)
    .join("\n");
  await writeFile(file.replace(/\.html$/, ".md"), md);
  count++;
}
console.log(`build-markdown: wrote ${count} Markdown pages`);
