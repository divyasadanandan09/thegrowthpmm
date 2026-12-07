import { test } from "node:test";
import assert from "node:assert/strict";
import {
  isBlockedIPLiteral,
  parsePublicUrl,
  safeFetchHtml,
  FetchBlockedError,
} from "../lib/safe-fetch.js";

test("blocks private, loopback and reserved IPv4", () => {
  for (const ip of ["127.0.0.1", "10.1.2.3", "172.16.0.1", "172.31.255.255", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "224.0.0.1", "255.255.255.255", "198.18.0.1"]) {
    assert.equal(isBlockedIPLiteral(ip), true, ip);
  }
  for (const ip of ["8.8.8.8", "1.1.1.1", "172.32.0.1", "104.16.0.1"]) {
    assert.equal(isBlockedIPLiteral(ip), false, ip);
  }
});

test("blocks private IPv6 and IPv4 hidden inside IPv6", () => {
  for (const ip of ["::1", "::", "[::1]", "fc00::1", "fd12:3456::1", "fe80::1", "ff02::1", "::ffff:127.0.0.1", "::ffff:7f00:1", "64:ff9b::a00:1", "2002:c0a8:0101::1", "2001:db8::1", "2001:0:4136:e378::1"]) {
    assert.equal(isBlockedIPLiteral(ip), true, ip);
  }
  for (const ip of ["2606:4700:4700::1111", "2001:4860:4860::8888", "::ffff:8.8.8.8"]) {
    assert.equal(isBlockedIPLiteral(ip), false, ip);
  }
  assert.equal(isBlockedIPLiteral("example.com"), null);
  assert.equal(isBlockedIPLiteral("cafe.be"), null);
});

test("URL shape: protocol, port, credentials, internal names", () => {
  assert.equal(parsePublicUrl("example.com").href, "https://example.com/");
  const bad = [
    "file:///etc/passwd",
    "ftp://example.com",
    "javascript:alert(1)",
    "http://user:pass@example.com",
    "http://example.com:8080",
    "http://localhost",
    "http://foo.localhost",
    "http://metadata.google.internal",
    "http://intranet",
    "http://127.0.0.1",
    "http://2130706433", // decimal 127.0.0.1
    "http://0x7f.1", // hex 127.0.0.1
    "http://017700000001", // octal 127.0.0.1
    "http://[::1]/",
    "http://[::ffff:169.254.169.254]/",
    "http://printer.local",
  ];
  for (const u of bad) {
    assert.throws(() => parsePublicUrl(u), FetchBlockedError, u);
  }
});

// A fake network: DNS answers from a table, pages from a table.
function fakeNet({ dns = {}, pages = {} }) {
  const calls = [];
  const impl = async (url, init = {}) => {
    calls.push(url);
    const u = new URL(url);
    if (u.hostname === "cloudflare-dns.com") {
      const name = u.searchParams.get("name");
      const type = u.searchParams.get("type");
      const recs = (dns[name] || []).filter((ip) => (type === "A" ? !ip.includes(":") : ip.includes(":")));
      return Response.json({ Status: 0, Answer: recs.map((data) => ({ type: type === "A" ? 1 : 28, data })) });
    }
    const page = pages[url];
    if (!page) return new Response("nope", { status: 404 });
    if (init.signal?.aborted) throw new DOMException("aborted", "AbortError");
    if (page.delay) {
      await new Promise((resolve, reject) => {
        const t = setTimeout(resolve, page.delay);
        init.signal?.addEventListener("abort", () => {
          clearTimeout(t);
          reject(new DOMException("aborted", "AbortError"));
        });
      });
    }
    return new Response(page.body ?? "", { status: page.status ?? 200, headers: page.headers ?? { "content-type": "text/html" } });
  };
  return { impl, calls };
}

test("fetches a public page", async () => {
  const net = fakeNet({
    dns: { "example.com": ["93.184.216.34"] },
    pages: { "https://example.com/": { body: "<h1>Hi</h1>" } },
  });
  const r = await safeFetchHtml("example.com", { fetchImpl: net.impl });
  assert.equal(r.html, "<h1>Hi</h1>");
});

test("refuses a domain that resolves to a private address", async () => {
  const net = fakeNet({ dns: { "evil.example.org": ["93.184.216.34", "10.0.0.5"] } });
  await assert.rejects(safeFetchHtml("https://evil.example.org", { fetchImpl: net.impl }), { code: "blocked" });
  assert.ok(!net.calls.includes("https://evil.example.org/"), "never fetched the page");
});

test("re-checks every redirect hop", async () => {
  const net = fakeNet({
    dns: { "public.example.org": ["93.184.216.34"] },
    pages: {
      "https://public.example.org/": { status: 302, headers: { location: "http://169.254.169.254/latest/meta-data/" } },
    },
  });
  await assert.rejects(safeFetchHtml("https://public.example.org", { fetchImpl: net.impl }), { code: "blocked" });
});

test("redirect to a name that resolves privately is refused", async () => {
  const net = fakeNet({
    dns: { "a.example.org": ["93.184.216.34"], "b.example.org": ["127.0.0.1"] },
    pages: { "https://a.example.org/": { status: 301, headers: { location: "https://b.example.org/" } } },
  });
  await assert.rejects(safeFetchHtml("https://a.example.org", { fetchImpl: net.impl }), { code: "blocked" });
});

test("caps redirects", async () => {
  const pages = {};
  for (let i = 0; i < 10; i++) pages[`https://r.example.org/${i}`] = { status: 302, headers: { location: `/${i + 1}` } };
  const net = fakeNet({ dns: { "r.example.org": ["93.184.216.34"] }, pages });
  await assert.rejects(safeFetchHtml("https://r.example.org/0", { fetchImpl: net.impl }), { code: "redirect" });
});

test("caps response size", async () => {
  const big = "<h1>x</h1>" + "a".repeat(50_000);
  const net = fakeNet({ dns: { "big.example.org": ["93.184.216.34"] }, pages: { "https://big.example.org/": { body: big } } });
  const r = await safeFetchHtml("https://big.example.org", { fetchImpl: net.impl, maxBytes: 1000 });
  assert.equal(r.html.length, 1000);
  assert.equal(r.truncated, true);
});

test("refuses non-HTML", async () => {
  const net = fakeNet({
    dns: { "pdf.example.org": ["93.184.216.34"] },
    pages: { "https://pdf.example.org/": { body: "%PDF", headers: { "content-type": "application/pdf" } } },
  });
  await assert.rejects(safeFetchHtml("https://pdf.example.org", { fetchImpl: net.impl }), { code: "not_html" });
});

test("times out", async () => {
  const net = fakeNet({
    dns: { "slow.example.org": ["93.184.216.34"] },
    pages: { "https://slow.example.org/": { body: "<h1>x</h1>", delay: 500 } },
  });
  await assert.rejects(safeFetchHtml("https://slow.example.org", { fetchImpl: net.impl, timeoutMs: 50 }), { code: "timeout" });
});
