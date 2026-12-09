// Render the frozen content templates for one article.
//   node content-templates/render.mjs content-assets/<slug>/spec.json
// The spec holds only words; every layout decision lives in the templates.
// Outputs (each only if its key is in the spec):
//   linkImage -> public/og/<slug>.png                 link preview on LinkedIn, Slack, X (1200x630)
//   social    -> content-assets/<slug>/linkedin-image.png      single LinkedIn image (1080x1350)
//   carousel  -> content-assets/<slug>/linkedin-carousel.pdf   LinkedIn document carousel (1080x1350 pages)
//   document  -> public/downloads/<slug>.pdf          downloadable checklist / framework (A4)
// Plus a preview PNG of every carousel slide and document page in content-assets/<slug>/preview/.
import { createRequire } from "node:module";
import { readFileSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const specPath = process.argv[2];
if (!specPath) { console.error("usage: node content-templates/render.mjs <spec.json>"); process.exit(1); }
const spec = JSON.parse(readFileSync(specPath, "utf8"));
const slug = spec.slug;
if (!/^[a-z0-9-]+$/.test(slug || "")) { console.error("spec.slug must be the article slug"); process.exit(1); }

// House rules apply to visuals too.
const text = JSON.stringify(spec);
const bad = [[/[—–]/, "em or en dash"], [/₹|\blakh\b|US\$|€|\bAED\b/i, "a price"], [/head of pmm/i, "Head of PMM"], [/7\.35/, "7.35x"], [/B2B SaaS/i, "B2B SaaS"]]
  .filter(([re]) => re.test(text)).map(([, m]) => m);
if (bad.length) { console.error(`spec breaks house rules: ${bad.join(", ")}`); process.exit(1); }

// The sample spec renders everything into content-templates/samples/ instead,
// so the frozen look can be reviewed without touching the site.
const SAMPLE = slug === "template-samples";
const assets = SAMPLE ? resolve(here, "samples") : resolve(root, "content-assets", slug);
const ogDir = SAMPLE ? assets : resolve(root, "public/og");
const dlDir = SAMPLE ? assets : resolve(root, "public/downloads");
mkdirSync(resolve(assets, "preview"), { recursive: true });
// Playwright comes from the environment (preinstalled in Claude cloud sessions), not package.json.
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch();

async function open(file, w, h) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(resolve(here, file)).href);
  await page.evaluate(async () => {
    await Promise.all(["800 40px 'Bricolage Grotesque'", "400 20px Inter", "700 20px Inter", "700 40px Caveat"].map((f) => document.fonts.load(f)));
  });
  return page;
}
async function run(page, data) {
  await page.evaluate((d) => window.render(d), data);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(150);
}
const out = [];

if (spec.linkImage) {
  const p = await open("link-image.html", 1200, 630);
  await run(p, { tag: spec.tag, ...spec.linkImage });
  mkdirSync(ogDir, { recursive: true });
  const f = resolve(ogDir, `${slug}.png`);
  await p.locator("#f").screenshot({ path: f }); out.push(f); await p.close();
}
if (spec.social) {
  const p = await open("social-image.html", 1080, 1350);
  await run(p, spec.social);
  const f = resolve(assets, "linkedin-image.png");
  await p.locator("#f").screenshot({ path: f }); out.push(f); await p.close();
}
async function paged(file, data, w, h, pdfOpts, pdfPath, sel, prefix) {
  const p = await open(file, w, h);
  await run(p, data);
  const pages = p.locator(sel);
  const n = await pages.count();
  for (let i = 0; i < n; i++) await pages.nth(i).screenshot({ path: resolve(assets, "preview", `${prefix}-${String(i + 1).padStart(2, "0")}.png`) });
  await p.pdf({ path: pdfPath, printBackground: true, ...pdfOpts });
  out.push(`${pdfPath} (${n} pages)`); await p.close();
}
if (spec.carousel) {
  await paged("carousel.html", spec.carousel, 1080, 1350, { width: "1080px", height: "1350px" }, resolve(assets, "linkedin-carousel.pdf"), "section.s", "carousel");
}
if (spec.document) {
  mkdirSync(dlDir, { recursive: true });
  await paged("document.html", spec.document, 794, 1123, { format: "A4" }, resolve(dlDir, `${slug}.pdf`), "section.p", "document");
}
await browser.close();
console.log(out.map((o) => "wrote " + o.replace(root + "/", "")).join("\n"));
