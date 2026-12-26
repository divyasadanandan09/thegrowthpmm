// Runs in front of every page (see public/_routes.json for what it skips).
// Added 26 Dec 2026 for Cloudflare's Agent Readiness score. Two jobs:
//
// 1. One address. The apex domain (thegrowthpmm.com) 301s to www, so agents and
//    search see one site, not two copies.
// 2. Markdown for agents. A GET that asks for text/markdown gets the index.md that
//    scripts/build-markdown.mjs wrote next to the page at build time. Everything
//    else passes straight through untouched, apart from `Vary: Accept` on pages.
//
// Any error falls back to the normal response, so this can never take a page down.
const APEX = "thegrowthpmm.com";
const CANONICAL = "www.thegrowthpmm.com";

const wantsMarkdown = (req) => /\btext\/markdown\b/i.test(req.headers.get("Accept") || "");

function markdownPath(pathname) {
  if (pathname.endsWith("/")) return `${pathname}index.md`;
  if (/\.[a-z0-9]+$/i.test(pathname)) return null; // a file, not a page
  return `${pathname}/index.md`;
}

function withVary(res) {
  const type = res.headers.get("Content-Type") || "";
  if (!type.startsWith("text/html")) return res;
  const out = new Response(res.body, res);
  out.headers.append("Vary", "Accept");
  return out;
}

export async function onRequest(context) {
  const { request, env, next } = context;
  let res;
  try {
    const url = new URL(request.url);

    if (url.hostname === APEX) {
      url.hostname = CANONICAL;
      return Response.redirect(url.toString(), 301);
    }

    const isRead = request.method === "GET" || request.method === "HEAD";
    if (isRead && wantsMarkdown(request) && env.ASSETS) {
      const mdPath = markdownPath(url.pathname);
      if (mdPath) {
        const md = await env.ASSETS.fetch(new URL(mdPath, url));
        const type = md.headers.get("Content-Type") || "";
        if (md.ok && !type.startsWith("text/html")) {
          return new Response(request.method === "HEAD" ? null : md.body, {
            status: 200,
            headers: {
              "Content-Type": "text/markdown; charset=utf-8",
              Vary: "Accept",
              "Content-Signal": "search=yes, ai-input=yes, ai-train=yes",
              "Cache-Control": "public, max-age=0, must-revalidate",
              "Access-Control-Allow-Origin": "*",
              "X-Content-Type-Options": "nosniff",
            },
          });
        }
      }
    }

    res = await next();
    return withVary(res);
  } catch (err) {
    return res ?? next();
  }
}
