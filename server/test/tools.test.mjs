import { test } from "node:test";
import assert from "node:assert/strict";
import { extractFromHtml, extractFromPaste, scoreMessaging } from "../tools/messaging-score.js";
import { buildQueries, parseAnswerJson, summarise, mentions, collectSources } from "../tools/ai-visibility.js";
import { checkEmailShape, normaliseEmail } from "../lib/email.js";
import { reserveVisibilityRun, visibilityQuota, nextMonthStart } from "../lib/limits.js";

// ---------------------------------------------------------------- messaging

const GOOD = `<!doctype html><html><head><title>Ledgerly | Close your books in 2 days</title>
<meta name="description" content="Ledgerly helps finance teams at B2B SaaS companies close the month in two days instead of ten, without spreadsheets.">
</head><body><nav><a class="btn" href="/login">Log in</a></nav>
<section><h1>Close your books in 2 days, not 10</h1>
<p>Ledgerly reconciles your bank, billing and payroll automatically, so finance teams at B2B SaaS companies stop living in spreadsheets.</p>
<a class="btn-primary" href="/demo">See your close in 2 days</a>
<p>Trusted by 400+ finance teams</p></section>
<section><h2>How it works</h2></section></body></html>`;

const BAD = `<html><head><title>Home</title></head><body>
<h1>We revolutionize the way businesses leverage innovative, seamless, end-to-end solutions for the future of work</h1>
<h1>Welcome</h1>
<p>We are a team of passionate people. Our platform is the best. We help.</p>
<button>Learn more</button></body></html>`;

test("extracts headline, subhead, CTA, meta", () => {
  const x = extractFromHtml(GOOD);
  assert.equal(x.headline, "Close your books in 2 days, not 10");
  assert.match(x.subhead, /^Ledgerly reconciles/);
  assert.equal(x.ctas[0], "See your close in 2 days");
  assert.match(x.metaDescription, /finance teams/);
  assert.equal(x.h1Count, 1);
});

test("good hero scores high, bad hero scores low", () => {
  const good = scoreMessaging(extractFromHtml(GOOD));
  const bad = scoreMessaging(extractFromHtml(BAD));
  assert.ok(good.score >= 80, `good scored ${good.score}`);
  assert.ok(bad.score < 50, `bad scored ${bad.score}`);
  const plain = bad.checks.find((c) => c.id === "plain_language");
  assert.equal(plain.status, "fail");
  assert.ok(plain.fix);
  assert.equal(bad.checks.find((c) => c.id === "cta").status, "warn");
});

test("pasted copy skips URL-only checks and still scores out of 100", () => {
  const r = scoreMessaging(
    extractFromPaste({ headline: "Hire your first PMM before you can afford one", subhead: "Fractional product marketing for post-PMF B2B startups.", cta: "Book free consultation" })
  );
  assert.ok(!r.checks.some((c) => c.id === "meta" || c.id === "proof"));
  assert.ok(r.score > 0 && r.score <= 100);
});

test("ignores script and style content", () => {
  const x = extractFromHtml(`<body><script>var h1="<h1>fake</h1>"</script><h1>Real</h1></body>`);
  assert.equal(x.headline, "Real");
});

// ---------------------------------------------------------------- visibility

test("queries name the category and audience, and the brand only in the last", () => {
  const q = buildQueries({ brand: "Ledgerly", category: "month-end close software", audience: "SaaS finance teams" });
  assert.equal(q.length, 3);
  assert.ok(!q[0].includes("Ledgerly") && !q[1].includes("Ledgerly"));
  assert.ok(q[2].includes("Ledgerly"));
  assert.ok(q[0].includes("SaaS finance teams"));
});

test("parses the trailing json block", () => {
  const text = 'Here you go.\n```json\n{"answers":[{"question":"q","answer":"Try FloQast or Ledgerly.","vendors":["FloQast","Ledgerly"]}]}\n```';
  const a = parseAnswerJson(text);
  assert.equal(a[0].vendors[1], "Ledgerly");
});

test("brand mention is word-bounded and case-insensitive", () => {
  assert.equal(mentions("try ledgerly today", "Ledgerly"), true);
  assert.equal(mentions("try Ledgerlyfy today", "Ledgerly"), false);
  assert.equal(mentions("Notion.so is good", "Notion"), true);
});

test("summarise decides mentions itself and counts own-domain citations", () => {
  const queries = ["q1", "q2", "q3"];
  const answers = [
    { answer: "FloQast and BlackLine lead.", vendors: ["FloQast", "BlackLine", "Ledgerly"] }, // model lists it, text doesn't: vendors still count
    { answer: "FloQast, Numeric.", vendors: ["FloQast", "Numeric"] },
    { answer: "Ledgerly is a close tool.", vendors: ["Ledgerly"] },
  ];
  const sources = [
    { url: "https://www.ledgerly.io/pricing", title: "" },
    { url: "https://floqast.com", title: "" },
    { url: "https://notledgerly.io", title: "" },
  ];
  const s = summarise({ brand: "Ledgerly", domain: "ledgerly.io", queries, answers, sources });
  assert.equal(s.categoryHits, 1);
  assert.equal(s.verdict, "patchy");
  assert.equal(s.results[0].position, 3);
  assert.equal(s.ownDomainCited, 1);
});

test("collects search result and citation URLs", () => {
  const content = [
    { type: "web_search_tool_result", content: [{ type: "web_search_result", url: "https://a.com", title: "A" }] },
    { type: "text", text: "x", citations: [{ url: "https://b.com", title: "B" }] },
    { type: "web_search_tool_result", content: { type: "web_search_tool_result_error", error_code: "max_uses_exceeded" } },
  ];
  assert.deepEqual(collectSources(content).map((s) => s.url), ["https://a.com", "https://b.com"]);
});

// ---------------------------------------------------------------- email

test("work-email gate", () => {
  assert.equal(checkEmailShape(normaliseEmail(" Founder@Ledgerly.io ")), null);
  assert.match(checkEmailShape("someone@gmail.com"), /work email/);
  assert.match(checkEmailShape("x@mailinator.com"), /work email/);
  assert.match(checkEmailShape("not-an-email"), /doesn't look right/);
});

// ---------------------------------------------------------------- limits

function memKV() {
  const m = new Map();
  return {
    m,
    async get(k) {
      return m.has(k) ? m.get(k) : null;
    },
    async put(k, v) {
      m.set(k, v);
    },
    async delete(k) {
      m.delete(k);
    },
  };
}

test("monthly cap, per-email and per-IP limits", async () => {
  const env = { TOOLS_KV: memKV(), VISIBILITY_MONTHLY_CAP: "3", VISIBILITY_PER_EMAIL: "1", VISIBILITY_PER_IP: "2" };
  const now = new Date("2026-12-07T10:00:00Z");

  const a = await reserveVisibilityRun(env, { email: "a@x.io", ip: "1.1.1.1" }, now);
  assert.equal(a.ok, true);
  assert.equal(a.quota.remaining, 2);

  const again = await reserveVisibilityRun(env, { email: "a@x.io", ip: "2.2.2.2" }, now);
  assert.deepEqual([again.ok, again.reason], [false, "per_email"]);

  const b = await reserveVisibilityRun(env, { email: "b@x.io", ip: "1.1.1.1" }, now);
  assert.equal(b.ok, true);
  const c = await reserveVisibilityRun(env, { email: "c@x.io", ip: "1.1.1.1" }, now);
  assert.deepEqual([c.ok, c.reason], [false, "per_ip"]);

  const d = await reserveVisibilityRun(env, { email: "d@x.io", ip: "3.3.3.3" }, now);
  assert.equal(d.ok, true);
  const e = await reserveVisibilityRun(env, { email: "e@x.io", ip: "4.4.4.4" }, now);
  assert.deepEqual([e.ok, e.reason], [false, "monthly_cap"]);
  assert.equal((await visibilityQuota(env, now)).remaining, 0);

  // A failed run gives its slot back.
  await d.release();
  assert.equal((await visibilityQuota(env, now)).remaining, 1);
  const d2 = await reserveVisibilityRun(env, { email: "d@x.io", ip: "3.3.3.3" }, now);
  assert.equal(d2.ok, true);

  // Next month starts fresh.
  const jan = new Date("2027-01-01T00:00:00Z");
  assert.equal((await visibilityQuota(env, jan)).remaining, 3);
  assert.equal(nextMonthStart(now), "2027-01-01");
});

test("raw email and IP are never stored as keys", async () => {
  const env = { TOOLS_KV: memKV() };
  await reserveVisibilityRun(env, { email: "secret@x.io", ip: "9.9.9.9" });
  for (const k of env.TOOLS_KV.m.keys()) {
    assert.ok(!k.includes("secret") && !k.includes("9.9.9.9"), k);
  }
});

// --- results email ---------------------------------------------------------
import { emailVisibilityResult, resultsEmailEnabled } from "../lib/mailer.js";

const sampleResult = {
  verdict: "patchy", categoryHits: 1, categoryTotal: 2, ownDomainCited: 0,
  results: [{ question: "q1", mentioned: true, position: 2, vendors: ["A", "Acme"], answer: "x", kind: "category" }],
};

test("results email stays off without the shared secret", async () => {
  assert.equal(resultsEmailEnabled({ PUBLIC_AUDIT_ENDPOINT: "https://x" }), false);
  let called = false;
  const r = await emailVisibilityResult({ PUBLIC_AUDIT_ENDPOINT: "https://x" }, { email: "a@b.com", brand: "Acme", domain: "acme.com", category: "c", result: sampleResult }, async () => { called = true; });
  assert.equal(called, false);
  assert.equal(r.reason, "off");
});

test("results email posts a visibility payload with the secret and no answers", async () => {
  let sent;
  const env = { PUBLIC_AUDIT_ENDPOINT: "https://script.example/exec", VISIBILITY_EMAIL_SECRET: "s3cret" };
  const r = await emailVisibilityResult(env, { email: "a@b.com", brand: "Acme", domain: "acme.com", category: "c", result: sampleResult }, async (url, init) => {
    sent = { url, body: JSON.parse(init.body), ct: init.headers["content-type"] };
    return new Response(JSON.stringify({ ok: true, emailed: true }));
  });
  assert.equal(r.emailed, true);
  assert.equal(sent.url, env.PUBLIC_AUDIT_ENDPOINT);
  assert.equal(sent.body.type, "visibility");
  assert.equal(sent.body.secret, "s3cret");
  assert.equal(sent.body.results[0].answer, undefined);
  assert.match(sent.ct, /^text\/plain/);
});

test("results email reports a failure instead of throwing", async () => {
  const env = { PUBLIC_AUDIT_ENDPOINT: "https://x", VISIBILITY_EMAIL_SECRET: "s" };
  const r = await emailVisibilityResult(env, { email: "a@b.com", brand: "A", domain: "a.com", category: "c", result: sampleResult }, async () => { throw new Error("boom"); });
  assert.equal(r.emailed, false);
  assert.equal(r.reason, "boom");
});
