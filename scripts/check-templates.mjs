// Fails if a frozen content template changed. npm run check:templates [-- --update]
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const FILES = ["base.css", "lib.js", "link-image.html", "social-image.html", "carousel.html", "document.html", "render.mjs"];
const LOCK = "content-templates/templates.lock";
const now = Object.fromEntries(FILES.map((f) => [f, createHash("sha256").update(readFileSync(`content-templates/${f}`)).digest("hex")]));
if (process.argv.includes("--update")) {
  writeFileSync(LOCK, JSON.stringify({ version: 1, frozen: "2026-12-09", approvedBy: "Divya Sadanandan", files: now }, null, 2) + "\n");
  console.log("templates.lock updated. Only do this with Divya's approval.");
  process.exit(0);
}
const lock = JSON.parse(readFileSync(LOCK, "utf8")).files;
const changed = FILES.filter((f) => lock[f] !== now[f]);
if (changed.length) { console.log(`Frozen templates changed without approval: ${changed.join(", ")}`); process.exit(1); }
console.log("templates unchanged (frozen v1)");
