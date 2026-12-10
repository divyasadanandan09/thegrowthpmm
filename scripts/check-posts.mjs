// House-rule checker for src/content/posts/. Run: npm run check:posts [-- file ...]
// Errors fail (exit 1). Warnings print but pass. The weekly blog automation runs
// this before opening a pull request; run it yourself after editing a post.
// The rules come from CLAUDE.md and clients/the-growth-pmm/client-context.md.
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, basename } from "node:path";

const DIR = "src/content/posts";
const queue = JSON.parse(readFileSync("content-plan/queue.json", "utf8")).articles;
const args = process.argv.slice(2);
// Teardowns (src/content/teardowns/) follow the same house rules.
const list = (dir) =>
  existsSync(dir) ? readdirSync(dir).filter((f) => /\.(md|mdx)$/.test(f) && !f.startsWith("_")).map((f) => join(dir, f)) : [];
const files = args.length ? args : [...list(DIR), ...list("src/content/teardowns")];

const BANNED = [
  "delve", "leverage", "utilize", "facilitate", "showcase", "underscore", "foster", "embark", "garner",
  "harness", "myriad", "plethora", "intricate", "interplay", "pivotal", "tapestry", "realm", "unlock",
  "ever-evolving", "fast-paced", "in today's world", "it's worth noting", "importantly", "indeed",
  "notably", "of course", "to be clear", "interestingly", "in conclusion", "in summary", "ultimately",
  "at the end of the day", "all in all", "game-changer", "growth hacking", "thought leadership", "synergy",
  "not only", "let's walk through", "landscape", "journey", "leak", "leaks", "leaking",
];

let errors = 0;
let warnings = 0;
const err = (f, m) => { errors++; console.log(`  ERROR  ${m}`); };
const warn = (f, m) => { warnings++; console.log(`  warn   ${m}`); };

for (const file of files) {
  const raw = readFileSync(file, "utf8");
  const slug = basename(file).replace(/\.(md|mdx)$/, "");
  console.log(`\n${file}`);
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) { err(file, "no frontmatter block"); continue; }
  const [, fm, body] = m;

  // Visible text = body + frontmatter minus YAML comments and the fields where
  // search phrases like "B2B SaaS" are allowed (seoTitle, description, service).
  const fmLines = fm.split("\n");
  const visibleFm = [];
  let skipping = false;
  for (const line of fmLines) {
    if (/^\s*#/.test(line)) continue;
    const top = line.match(/^([A-Za-z]+):/);
    if (top) skipping = ["seoTitle", "description", "service"].includes(top[1]);
    if (!skipping) visibleFm.push(line);
  }
  const visible = visibleFm.join("\n") + "\n" + body;
  const noComments = fmLines.filter((l) => !/^\s*#/.test(l)).join("\n") + "\n" + body;

  // Hard rules
  if (/[—–]/.test(noComments)) err(file, "em or en dash found (zero-dash rule). Use a period or comma.");
  if (/₹|\blakh\b|\bINR\b|\bAED\b|€|US\$|\$\s?\d[\d,.]*k?\s?(\/\s?(mo|month|day|hour)\b|(per|a) (month|day|hour)\b)/i.test(noComments))
    err(file, "a price or currency figure. No prices anywhere on the site.");
  if (/7\.35/.test(noComments)) err(file, "7.35x is retired and must not appear.");
  if (/head of pmm/i.test(noComments)) err(file, 'say "Head of Product Marketing", never "Head of PMM".');
  if (/B2B SaaS/i.test(visible)) err(file, '"B2B SaaS" in visible copy. Allowed only in seoTitle, description and service schema.');
  if (/\[(CLIENT DATA|INSERT|External citation|Internal link|OUR RESEARCH|PRELIMINARY)|⚠|\bTODO\b|\bTKTK\b/i.test(noComments))
    err(file, "an unresolved placeholder or verification flag is still in the copy.");
  if (/fractional-head-of-pmm/.test(noComments)) err(file, "links the old /fractional-head-of-pmm URL. Use /fractional-head-of-product-marketing/.");
  if (/[“”‘’]/.test(noComments)) warn(file, "curly quotes found. Use straight quotes.");

  // Internal links must end in a slash (Cloudflare redirects the slashless form).
  const links = [...noComments.matchAll(/\]\((\/[^)\s]*)\)|href[:=]\s*["'](\/[^"']*)["']/g)].map((x) => x[1] || x[2]);
  for (const href of links) {
    const path = href.split(/[?#]/)[0];
    if (path !== "/" && !path.endsWith("/") && !/\.[a-z0-9]+$/i.test(path))
      err(file, `internal link ${href} needs a trailing slash.`);
  }

  // Visuals: the link image and any download must exist (rendered from content-templates/).
  const img = (fm.match(/^image:\s*"(.*)"\s*$/m) || [])[1];
  if (img && !existsSync(`public${img}`)) err(file, `image ${img} is missing. Run npm run render:visuals.`);
  for (const href of links) if (href.startsWith("/downloads/") && !existsSync(`public${href.split(/[?#]/)[0]}`)) err(file, `download ${href} is missing. Run npm run render:visuals.`);

  // Frontmatter shape
  const title = (fm.match(/^title:\s*"(.*)"\s*$/m) || [])[1];
  if (title && !title.endsWith(".") && !title.endsWith("?")) warn(file, "title should end with a period (house style).");
  const seo = (fm.match(/^seoTitle:\s*"(.*)"\s*$/m) || [])[1] || "";
  if (seo.length > 75) warn(file, `seoTitle is ${seo.length} characters (aim for 60 or fewer before " | The Growth PMM").`);
  const desc = (fm.match(/^description:\s*"(.*)"\s*$/m) || [])[1] || "";
  if (desc.length > 165) warn(file, `description is ${desc.length} characters (aim for 160 or fewer).`);

  // Style warnings
  const prose = body.replace(/```[\s\S]*?```/g, "").replace(/<[^>]+>/g, " ");
  const semis = (prose.match(/[a-z];\s/gi) || []).length;
  if (semis) warn(file, `${semis} semicolon(s) in prose.`);
  const lower = visible.toLowerCase();
  const hits = BANNED.filter((w) => new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(lower));
  if (hits.length) warn(file, `banlist words: ${hits.join(", ")}`);

  // Plan articles: must link their owner page(s), and sit in the word range.
  const item = queue.find((a) => a.slug === slug);
  if (item) {
    for (const l of item.links) if (!links.some((h) => h.split(/[?#]/)[0] === l.href)) err(file, `must link its owner page ${l.href} (anchor: "${l.anchor}").`);
    const words = prose.split(/\s+/).filter(Boolean).length;
    if (words < 1200 || words > 2200) warn(file, `body is ${words} words (plan range 1,400 to 2,000).`);
    if (!/^faqs:/m.test(fm)) err(file, "plan articles need 3 to 4 faqs (they become FAQ schema).");
    if (!img) err(file, "plan articles need a link image (image: /og/<slug>.png from content-templates/link-image.html).");
  }
}

console.log(`\n${errors} error(s), ${warnings} warning(s)`);
process.exit(errors ? 1 : 0);
