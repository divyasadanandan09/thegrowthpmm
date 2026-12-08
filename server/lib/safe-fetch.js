// Fetches a page that a visitor named, without letting that visitor point the
// Worker at anything it should not reach.
//
// Every rule here exists because the URL is attacker-controlled:
//   - http/https on ports 80/443 only, no credentials in the URL
//   - hostnames like localhost, *.internal, single-label names are refused
//   - IP literals and every address the name resolves to (A and AAAA) must be
//     public; private, loopback, link-local, CGNAT, multicast, documentation
//     and reserved ranges are refused, including IPv4 hidden inside IPv6
//     (mapped, NAT64, 6to4)
//   - redirects are followed by hand, at most MAX_REDIRECTS, and every hop goes
//     through the same checks, so a public URL cannot bounce to an internal one
//   - one deadline covers DNS, every hop and the body
//   - the body is read as a stream and cut off at maxBytes
//
// Known gap: the Worker's own fetch() resolves the name again, so a hostile DNS
// server could answer differently the second time (rebinding). Workers cannot
// pin an IP for an HTTPS fetch, and on Cloudflare's network fetch() does not
// reach private RFC 1918 space anyway, so the DNS check is defence in depth,
// not the only wall.

export const MAX_REDIRECTS = 4;
export const DEFAULT_TIMEOUT_MS = 8000;
export const DEFAULT_MAX_BYTES = 1_000_000;

export class FetchBlockedError extends Error {
  constructor(message, code = "blocked") {
    super(message);
    this.name = "FetchBlockedError";
    this.code = code;
  }
}

const BLOCKED_SUFFIXES = [
  ".localhost",
  ".local",
  ".internal",
  ".intranet",
  ".lan",
  ".home",
  ".corp",
  ".home.arpa",
  ".arpa",
  ".onion",
  ".test",
  ".invalid",
  ".example",
];

// ---------------------------------------------------------------------------
// IP classification

export function parseIPv4(str) {
  const parts = str.split(".");
  if (parts.length !== 4) return null;
  const out = [];
  for (const p of parts) {
    if (!/^\d{1,3}$/.test(p)) return null;
    const n = Number(p);
    if (n > 255) return null;
    out.push(n);
  }
  return out;
}

function inV4(ip, base, bits) {
  const toInt = (a) => ((a[0] << 24) >>> 0) + (a[1] << 16) + (a[2] << 8) + a[3];
  const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
  return ((toInt(ip) & mask) >>> 0) === ((toInt(base) & mask) >>> 0);
}

const V4_BLOCKED = [
  [[0, 0, 0, 0], 8], // "this" network
  [[10, 0, 0, 0], 8], // private
  [[100, 64, 0, 0], 10], // CGNAT
  [[127, 0, 0, 0], 8], // loopback
  [[169, 254, 0, 0], 16], // link-local, cloud metadata
  [[172, 16, 0, 0], 12], // private
  [[192, 0, 0, 0], 24], // IETF protocol assignments
  [[192, 0, 2, 0], 24], // documentation
  [[192, 88, 99, 0], 24], // 6to4 relay anycast
  [[192, 168, 0, 0], 16], // private
  [[198, 18, 0, 0], 15], // benchmarking
  [[198, 51, 100, 0], 24], // documentation
  [[203, 0, 113, 0], 24], // documentation
  [[224, 0, 0, 0], 4], // multicast
  [[240, 0, 0, 0], 4], // reserved + broadcast
];

export function isBlockedIPv4(ip) {
  return V4_BLOCKED.some(([base, bits]) => inV4(ip, base, bits));
}

// Returns eight 16-bit groups, or null.
export function parseIPv6(str) {
  let s = str.toLowerCase();
  if (s.startsWith("[") && s.endsWith("]")) s = s.slice(1, -1);
  const zone = s.indexOf("%");
  if (zone !== -1) s = s.slice(0, zone);
  if (!/^[0-9a-f:.]+$/.test(s)) return null;

  // Trailing dotted IPv4 (e.g. ::ffff:127.0.0.1)
  let tail = [];
  const lastColon = s.lastIndexOf(":");
  if (s.includes(".")) {
    const v4 = parseIPv4(s.slice(lastColon + 1));
    if (!v4) return null;
    tail = [(v4[0] << 8) | v4[1], (v4[2] << 8) | v4[3]];
    s = s.slice(0, lastColon + 1) + "0:0"; // placeholder, replaced below
  }

  const halves = s.split("::");
  if (halves.length > 2) return null;
  const head = halves[0] ? halves[0].split(":") : [];
  const rest = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  const want = 8;
  let groups;
  if (halves.length === 2) {
    const fill = want - head.length - rest.length;
    if (fill < 0) return null;
    groups = [...head, ...Array(fill).fill("0"), ...rest];
  } else {
    groups = head;
  }
  if (groups.length !== want) return null;
  const nums = [];
  for (const g of groups) {
    if (!/^[0-9a-f]{1,4}$/.test(g)) return null;
    nums.push(parseInt(g, 16));
  }
  if (tail.length) {
    nums[6] = tail[0];
    nums[7] = tail[1];
  }
  return nums;
}

function embeddedV4(g, hi, lo) {
  return [g[hi] >> 8, g[hi] & 0xff, g[lo] >> 8, g[lo] & 0xff];
}

export function isBlockedIPv6(g) {
  const allZeroUpTo = (n) => g.slice(0, n).every((x) => x === 0);
  if (allZeroUpTo(8)) return true; // ::
  if (allZeroUpTo(7) && g[7] === 1) return true; // ::1
  if ((g[0] & 0xfe00) === 0xfc00) return true; // fc00::/7 unique local
  if ((g[0] & 0xffc0) === 0xfe80) return true; // fe80::/10 link-local
  if ((g[0] & 0xffc0) === 0xfec0) return true; // fec0::/10 site-local (deprecated)
  if ((g[0] & 0xff00) === 0xff00) return true; // multicast
  if (g[0] === 0x2001 && g[1] === 0x0db8) return true; // documentation
  if (g[0] === 0x0100 && g[1] === 0 && g[2] === 0 && g[3] === 0) return true; // discard
  // IPv4-mapped ::ffff:a.b.c.d and IPv4-compatible ::a.b.c.d
  if (allZeroUpTo(5) && (g[5] === 0xffff || g[5] === 0)) {
    return isBlockedIPv4(embeddedV4(g, 6, 7));
  }
  // NAT64 64:ff9b::/96
  if (g[0] === 0x64 && g[1] === 0xff9b && g.slice(2, 6).every((x) => x === 0)) {
    return isBlockedIPv4(embeddedV4(g, 6, 7));
  }
  // 6to4 2002:AABB:CCDD::/48
  if (g[0] === 0x2002) return isBlockedIPv4(embeddedV4(g, 1, 2));
  // Teredo 2001:0::/32 hides an obfuscated client address; refuse outright
  if (g[0] === 0x2001 && g[1] === 0) return true;
  return false;
}

/** true if the string is an IP literal that must not be fetched */
export function isBlockedIPLiteral(host) {
  const v4 = parseIPv4(host);
  if (v4) return isBlockedIPv4(v4);
  const v6 = parseIPv6(host);
  if (v6) return isBlockedIPv6(v6);
  return null; // not an IP literal
}

// ---------------------------------------------------------------------------
// URL + DNS checks

/** Normalises user input into a URL, or throws FetchBlockedError. */
export function parsePublicUrl(input) {
  let raw = String(input || "").trim();
  if (!raw) throw new FetchBlockedError("Enter a URL.", "invalid_url");
  if (raw.length > 2048) throw new FetchBlockedError("That URL is too long.", "invalid_url");
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) raw = "https://" + raw;

  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new FetchBlockedError("That doesn't look like a valid URL.", "invalid_url");
  }
  assertUrlShape(url);
  return url;
}

export function assertUrlShape(url) {
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new FetchBlockedError("Only http and https URLs can be checked.", "invalid_url");
  }
  if (url.username || url.password) {
    throw new FetchBlockedError("URLs with a username or password can't be checked.", "invalid_url");
  }
  if (url.port && url.port !== "80" && url.port !== "443") {
    throw new FetchBlockedError("Only standard web ports can be checked.", "blocked");
  }
  // WHATWG URL has already turned 0x7f.1, 2130706433 and friends into dotted
  // IPv4, so the literal check below sees the canonical form.
  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  const literal = isBlockedIPLiteral(host);
  if (literal === true) throw new FetchBlockedError("That address is not on the public internet.", "blocked");
  if (literal === false) return; // public IP literal
  if (host === "localhost" || !host.includes(".")) {
    throw new FetchBlockedError("That address is not on the public internet.", "blocked");
  }
  if (BLOCKED_SUFFIXES.some((s) => host.endsWith(s))) {
    throw new FetchBlockedError("That address is not on the public internet.", "blocked");
  }
}

const DOH = "https://cloudflare-dns.com/dns-query";

async function resolve(host, type, signal, fetchImpl) {
  const res = await fetchImpl(`${DOH}?name=${encodeURIComponent(host)}&type=${type}`, {
    headers: { accept: "application/dns-json" },
    signal,
  });
  if (!res.ok) throw new FetchBlockedError("Couldn't look up that domain.", "dns");
  const body = await res.json();
  const want = type === "A" ? 1 : 28;
  return (body.Answer || []).filter((a) => a.type === want).map((a) => a.data);
}

/** Every A/AAAA answer must be public, and there must be at least one. */
export async function assertPublicDns(host, { signal, fetchImpl = fetch } = {}) {
  host = host.toLowerCase().replace(/\.$/, "");
  if (isBlockedIPLiteral(host) !== null) return; // literal, already checked
  const [a, aaaa] = await Promise.all([
    resolve(host, "A", signal, fetchImpl),
    resolve(host, "AAAA", signal, fetchImpl),
  ]);
  const all = [...a, ...aaaa];
  if (!all.length) throw new FetchBlockedError("That domain doesn't resolve.", "dns");
  for (const ip of all) {
    if (isBlockedIPLiteral(ip) !== false) {
      throw new FetchBlockedError("That domain points at a private address.", "blocked");
    }
  }
}

// ---------------------------------------------------------------------------
// The fetch itself

async function readCapped(res, maxBytes) {
  if (!res.body) return { text: "", truncated: false };
  const reader = res.body.getReader();
  const chunks = [];
  let total = 0;
  let truncated = false;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (total + value.byteLength > maxBytes) {
      chunks.push(value.slice(0, maxBytes - total));
      total = maxBytes;
      truncated = true;
      await reader.cancel().catch(() => {});
      break;
    }
    chunks.push(value);
    total += value.byteLength;
  }
  const buf = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) {
    buf.set(c, off);
    off += c.byteLength;
  }
  return { text: new TextDecoder("utf-8", { fatal: false }).decode(buf), truncated };
}

/**
 * Fetch an HTML page from a visitor-supplied URL.
 * Returns { url, status, html, truncated }.
 */
export async function safeFetchHtml(input, opts = {}) {
  const {
    timeoutMs = DEFAULT_TIMEOUT_MS,
    maxBytes = DEFAULT_MAX_BYTES,
    fetchImpl = fetch,
    userAgent = "TheGrowthPMM-MessagingScore/1.0 (+https://www.thegrowthpmm.com/tools/messaging-score/)",
  } = opts;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const signal = controller.signal;

  try {
    let url = parsePublicUrl(input);
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      assertUrlShape(url);
      await assertPublicDns(url.hostname, { signal, fetchImpl });

      const res = await fetchImpl(url.toString(), {
        method: "GET",
        redirect: "manual",
        signal,
        headers: {
          "user-agent": userAgent,
          accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.1",
        },
      });

      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get("location");
        await res.body?.cancel().catch(() => {});
        if (!loc) throw new FetchBlockedError("The page redirected without saying where.", "redirect");
        if (hop === MAX_REDIRECTS) throw new FetchBlockedError("Too many redirects.", "redirect");
        url = new URL(loc, url);
        continue;
      }

      if (!res.ok) {
        await res.body?.cancel().catch(() => {});
        throw new FetchBlockedError(`The page answered with HTTP ${res.status}.`, "http_status");
      }

      const type = (res.headers.get("content-type") || "").toLowerCase();
      if (type && !type.includes("html")) {
        await res.body?.cancel().catch(() => {});
        throw new FetchBlockedError("That URL isn't an HTML page.", "not_html");
      }

      const declared = Number(res.headers.get("content-length") || 0);
      if (declared > maxBytes * 5) {
        await res.body?.cancel().catch(() => {});
        throw new FetchBlockedError("That page is too large to check.", "too_large");
      }

      const { text, truncated } = await readCapped(res, maxBytes);
      return { url: url.toString(), status: res.status, html: text, truncated };
    }
    throw new FetchBlockedError("Too many redirects.", "redirect");
  } catch (err) {
    if (err instanceof FetchBlockedError) throw err;
    if (signal.aborted) throw new FetchBlockedError("The page took too long to respond.", "timeout");
    throw new FetchBlockedError("Couldn't load that page.", "fetch_failed");
  } finally {
    clearTimeout(timer);
  }
}
