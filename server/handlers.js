// The Growth PMM free tools API, served as Cloudflare Pages Functions.
//
// The site is a Cloudflare Pages project. Each file under functions/api/ is a
// thin route that calls one handler here, so the same git push that ships the
// static site ships these endpoints, on the same origin. Pages only invokes a
// Function for paths that have one (/api/*); every page is still static.
//
// Routes:
//   POST /api/messaging-score        rule-based homepage score, no model calls
//   POST /api/visibility             AI visibility check, work-email gated
//   GET  /api/admin/usage?key=...    private page for Divya: checks used/left this month
//   GET  /api/admin/leads?key=...    CSV of visibility-check leads
//
// The remaining-checks count is deliberately NOT shown to visitors (Divya,
// 8 Dec 2026). Only the admin page shows it. Admin routes take ADMIN_TOKEN as
// a Bearer header or as ?key= so the page can be bookmarked in a browser.
//
// Bindings on the Pages project (Settings > Bindings / Variables and secrets):
//   TOOLS_KV            KV namespace (required)
//   ANTHROPIC_API_KEY   encrypted secret (visibility check is off without it)
//   ADMIN_TOKEN         encrypted secret (lead export is off without it)
//   optional plain vars: VISIBILITY_MONTHLY_CAP (20), VISIBILITY_PER_EMAIL (1),
//   VISIBILITY_PER_IP (2), MESSAGING_PER_IP_HOUR (20), VISIBILITY_MODEL

import { safeFetchHtml, FetchBlockedError } from "./lib/safe-fetch.js";
import { reserveVisibilityRun, visibilityQuota, hitHourlyLimit, intVar } from "./lib/limits.js";
import { normaliseEmail, checkEmailShape, domainHasMx } from "./lib/email.js";
import { extractFromHtml, extractFromPaste, scoreMessaging } from "./tools/messaging-score.js";
import { runVisibilityCheck } from "./tools/ai-visibility.js";
import { emailVisibilityResult, resultsEmailEnabled } from "./lib/mailer.js";

const MAX_BODY_BYTES = 8_000;

function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      ...extra,
    },
  });
}

function fail(status, error, message, extra = {}) {
  return json({ ok: false, error, message, ...extra }, status);
}

// Same origin as the site, so there is no CORS to configure. A browser on
// another site still sends Origin on a cross-site POST; refusing those stops
// a third-party page from spending the monthly quota through its visitors.
// curl sends no Origin and is not meant to be stopped here: the limits do that.
function originAllowed(request) {
  const origin = request.headers.get("origin");
  return !origin || origin === new URL(request.url).origin;
}

async function readJsonBody(request) {
  const type = request.headers.get("content-type") || "";
  if (!type.includes("application/json")) return { error: "Send JSON." };
  const declared = Number(request.headers.get("content-length") || 0);
  if (declared > MAX_BODY_BYTES) return { error: "Request too large." };
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return { error: "Request too large." };
  try {
    const body = JSON.parse(text);
    if (!body || typeof body !== "object" || Array.isArray(body)) return { error: "Send a JSON object." };
    return { body };
  } catch {
    return { error: "That wasn't valid JSON." };
  }
}

function clientIp(request) {
  return request.headers.get("cf-connecting-ip") || "unknown";
}

function clean(s, max) {
  return String(s ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

// ---------------------------------------------------------------------------

async function handleMessagingScore(request, env) {
  const { body, error } = await readJsonBody(request);
  if (error) return fail(400, "bad_request", error);

  const limit = intVar(env, "MESSAGING_PER_IP_HOUR", 20);
  if (await hitHourlyLimit(env, "msg", clientIp(request), limit)) {
    return fail(429, "rate_limited", "That's a lot of checks in one hour. Try again in a little while.");
  }

  let extracted;
  if (body.url) {
    try {
      const page = await safeFetchHtml(body.url);
      extracted = extractFromHtml(page.html);
      extracted.finalUrl = page.url;
    } catch (err) {
      const msg = err instanceof FetchBlockedError ? err.message : "Couldn't load that page.";
      const code = err instanceof FetchBlockedError ? err.code : "fetch_failed";
      return fail(422, code, `${msg} You can paste your headline and subhead instead.`);
    }
    if (!extracted.headline) {
      return fail(
        422,
        "no_headline",
        "Couldn't find a headline on that page. If the site is built in JavaScript, the copy may not be in the HTML. Paste your headline and subhead instead."
      );
    }
  } else if (body.headline) {
    extracted = extractFromPaste({
      headline: clean(body.headline, 300),
      subhead: clean(body.subhead, 1000),
      cta: clean(body.cta, 80),
    });
  } else {
    return fail(400, "bad_request", "Enter a URL, or paste your headline.");
  }

  const result = scoreMessaging(extracted);
  return json({ ok: true, url: extracted.finalUrl || null, ...result });
}

// ---------------------------------------------------------------------------

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

async function handleUsage(request, env) {
  const key = adminKey(request, env);
  if (!key) return fail(401, "unauthorized", "Not authorised.");
  const q = await visibilityQuota(env);
  const resets = new Date(`${q.resetsOn}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>Free tools usage</title>
<style>body{font:16px/1.5 system-ui,sans-serif;max-width:560px;margin:48px auto;padding:0 20px;color:#16180f}
.big{font-size:56px;font-weight:800;line-height:1}small{color:#5f6470}a{color:#16180f}</style></head><body>
<h1>AI visibility check, this month</h1>
<p class="big">${q.remaining} <small>of ${q.limit} left</small></p>
<p>${q.used} used so far. The count goes back to ${q.limit} on ${escapeHtml(resets)}.</p>
<p><a href="/api/admin/leads?key=${encodeURIComponent(key)}">Download everyone who ran a check (CSV)</a></p>
<p><small>Private page. Anyone with this link can see these numbers, so don't share it.</small></p>
</body></html>`;
  return new Response(html, {
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex", "referrer-policy": "no-referrer" },
  });
}

function normaliseDomain(raw) {
  let s = clean(raw, 200).toLowerCase();
  if (!s) return "";
  if (!/^https?:\/\//.test(s)) s = `https://${s}`;
  try {
    const h = new URL(s).hostname.replace(/^www\./, "");
    return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(h) ? h : "";
  } catch {
    return "";
  }
}

const REPORT_TTL_DAYS = 180;

// GET /api/visibility/report?id=...: a saved report, for the share link.
async function handleReport(request, env) {
  const id = new URL(request.url).searchParams.get("id") || "";
  if (!/^[a-f0-9]{32}$/.test(id)) return fail(404, "not_found", "That report link isn't valid.");
  const report = await env.TOOLS_KV.get(`report:${id}`, "json");
  if (!report) return fail(404, "not_found", "This report has expired or doesn't exist. Reports are kept for 180 days.");
  return new Response(JSON.stringify({ ok: true, reportId: id, ...report }), {
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=300", "x-robots-tag": "noindex" },
  });
}

// GET /api/visibility: tells the page whether results will also be emailed,
// so it never promises an email the server won't send.
async function handleVisibilityConfig(request, env) {
  return json({ ok: true, emailResults: Boolean(env.ANTHROPIC_API_KEY) && resultsEmailEnabled(env) });
}

async function handleVisibility(request, env, ctx) {
  if (!env.ANTHROPIC_API_KEY) {
    return fail(503, "not_configured", "The AI visibility check isn't switched on yet. Try the messaging score instead.");
  }

  const { body, error } = await readJsonBody(request);
  if (error) return fail(400, "bad_request", error);

  // Honeypot: a hidden field people never see and bots tend to fill.
  if (body.company_website) return fail(400, "bad_request", "Something went wrong. Refresh and try again.");

  const email = normaliseEmail(body.email);
  const emailProblem = checkEmailShape(email);
  if (emailProblem) return fail(400, "bad_email", emailProblem);
  if (!(await domainHasMx(email.split("@")[1]))) {
    return fail(400, "bad_email", "That email domain can't receive mail. Use your work email.");
  }

  const brand = clean(body.brand, 60);
  const domain = normaliseDomain(body.domain);
  const category = clean(body.category, 80);
  const audience = clean(body.audience, 80);
  if (!brand) return fail(400, "bad_request", "Enter your brand or product name.");
  if (!domain) return fail(400, "bad_request", "Enter your website, like example.com.");
  if (!category || category.split(" ").length > 10) {
    return fail(400, "bad_request", "Describe your category in a few words, like \"expense management software\".");
  }

  const reservation = await reserveVisibilityRun(env, { email, ip: clientIp(request) });
  if (!reservation.ok) {
    const messages = {
      monthly_cap: "Free checks are paused for the rest of this month. They're back on the 1st. Want an answer sooner? Book a free consultation.",
      per_email: "You've already run your free check this month. Want the deeper version? Book a free consultation.",
      per_ip: "This network has already used its free checks this month.",
    };
    return fail(429, reservation.reason, messages[reservation.reason]);
  }

  // The whole job runs under waitUntil so it keeps going for a while if the
  // visitor's connection drops (a phone locking, a flaky network). The emailed
  // copy is the point of that: it still lands when the page can't show it.
  const emailing = resultsEmailEnabled(env);
  // Shareable report: an unguessable id, no email address in it, kept 180 days.
  const reportId = crypto.randomUUID().replace(/-/g, "");
  const reportUrl = `${new URL(request.url).origin}/tools/ai-visibility/report/?id=${reportId}`;
  const job = runVisibilityCheck(env, { brand, domain, category, audience }).then(async (result) => {
    const { usage, model, ...publicResult } = result;
    await env.TOOLS_KV.put(
      `report:${reportId}`,
      JSON.stringify({ brand, domain, category, createdAt: new Date().toISOString(), ...publicResult }),
      { expirationTtl: REPORT_TTL_DAYS * 86_400 }
    );
    return result;
  });
  const followUp = job.then(async (result) => {
    const ts = new Date().toISOString();
    const sent = await emailVisibilityResult(env, { email, brand, domain, category, result, reportUrl });
    // Lead record. Kept 400 days; export via /api/admin/leads.
    const lead = {
      ts,
      email,
      brand,
      domain,
      category,
      audience,
      verdict: result.verdict,
      categoryHits: `${result.categoryHits}/${result.categoryTotal}`,
      ownDomainCited: result.ownDomainCited,
      emailed: sent.emailed ? "sent" : sent.reason === "off" ? "off" : `NOT SENT: ${sent.reason}`,
      usage: result.usage,
    };
    await env.TOOLS_KV.put(`lead:vis:${ts}:${crypto.randomUUID().slice(0, 8)}`, JSON.stringify(lead), {
      expirationTtl: 400 * 86_400,
    });
  });
  ctx.waitUntil(followUp.catch((err) => console.error("visibility follow-up failed", err?.message || err)));

  let result;
  try {
    result = await job;
  } catch (err) {
    console.error("visibility check failed", err?.status || "", err?.message || err);
    ctx.waitUntil(reservation.release().catch(() => {}));
    return fail(502, "check_failed", "The check didn't complete, and it hasn't counted against your free run. Try again in a minute.");
  }

  const { usage, model, ...publicResult } = result;
  return json({ ok: true, brand, domain, category, emailing, reportId, ...publicResult });
}

// ---------------------------------------------------------------------------

function timingSafeEqual(a, b) {
  const enc = new TextEncoder();
  const x = enc.encode(a);
  const y = enc.encode(b);
  if (x.length !== y.length) return false;
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

function csvCell(v) {
  const s = typeof v === "object" && v !== null ? JSON.stringify(v) : String(v ?? "");
  // Neutralise spreadsheet formulas in visitor-supplied text.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

// Returns the verified admin key, or null.
function adminKey(request, env) {
  const auth = request.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : new URL(request.url).searchParams.get("key") || "";
  if (!env.ADMIN_TOKEN || !token || !timingSafeEqual(token, env.ADMIN_TOKEN)) return null;
  return token;
}

async function handleLeads(request, env) {
  if (!adminKey(request, env)) return fail(401, "unauthorized", "Not authorised.");
  const rows = [];
  let cursor;
  do {
    const page = await env.TOOLS_KV.list({ prefix: "lead:vis:", cursor });
    const values = await Promise.all(page.keys.map((k) => env.TOOLS_KV.get(k.name, "json")));
    rows.push(...values.filter(Boolean));
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);

  const cols = ["ts", "email", "brand", "domain", "category", "audience", "verdict", "categoryHits", "ownDomainCited", "emailed", "usage"];
  const csv = [cols.join(","), ...rows.map((r) => cols.map((c) => csvCell(r[c])).join(","))].join("\n");
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="visibility-leads.csv"',
      "cache-control": "no-store",
    },
  });
}

// ---------------------------------------------------------------------------

// Wraps a handler with the checks every route shares.
export function route(handler, { post = false } = {}) {
  return async (context) => {
    const { request, env } = context;
    const ctx = { waitUntil: (p) => context.waitUntil(p) };
    if (!env.TOOLS_KV) return fail(503, "not_configured", "Tools storage isn't configured.");
    try {
      if (post && !originAllowed(request)) {
        return fail(403, "forbidden_origin", "Requests from other sites aren't accepted.");
      }
      return await handler(request, env, ctx);
    } catch (err) {
      console.error("unhandled", err?.stack || err);
      return fail(500, "server_error", "Something went wrong on our side.");
    }
  };
}

export const messagingScore = route(handleMessagingScore, { post: true });
export const visibility = route(handleVisibility, { post: true });
export const visibilityConfig = route(handleVisibilityConfig);
export const report = route(handleReport);
export const usage = route(handleUsage);
export const leads = route(handleLeads);
