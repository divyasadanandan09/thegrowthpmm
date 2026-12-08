// Usage counters in Workers KV.
//
// KV is eventually consistent and has no atomic increment, so two runs that
// land in the same second can both read 19 and both write 20. The cap can
// therefore overshoot by a run or two under a burst. That is the accepted
// trade for KV (settled: KV counter, not a Durable Object). The hard money
// stop is the monthly spend limit on the Anthropic Console, which this
// counter is not a substitute for; see server/README.md.
//
// To narrow the race, a run is reserved (counted) BEFORE the model is called
// and released only if the call fails, so a slow run holds its slot.

const DAY = 86_400;

export function monthKey(now = new Date()) {
  return now.toISOString().slice(0, 7); // YYYY-MM, UTC
}

export function hourKey(now = new Date()) {
  return now.toISOString().slice(0, 13); // YYYY-MM-DDTHH, UTC
}

/** First day of next month, UTC, as YYYY-MM-DD. */
export function nextMonthStart(now = new Date()) {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  return d.toISOString().slice(0, 10);
}

export async function sha256Hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function readInt(kv, key) {
  const v = await kv.get(key);
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

async function writeInt(kv, key, n, ttl) {
  if (n <= 0) return kv.delete(key);
  return kv.put(key, String(n), { expirationTtl: ttl });
}

export function intVar(env, name, fallback) {
  const n = Number(env[name]);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
}

// ---------------------------------------------------------------------------
// AI visibility: global monthly cap + per-email + per-IP

export function visibilityLimits(env) {
  return {
    monthlyCap: intVar(env, "VISIBILITY_MONTHLY_CAP", 20),
    perEmail: intVar(env, "VISIBILITY_PER_EMAIL", 1),
    perIp: intVar(env, "VISIBILITY_PER_IP", 2),
  };
}

function visKeys(month, emailHash, ipHash) {
  return {
    global: `vis:count:${month}`,
    email: `vis:email:${month}:${emailHash}`,
    ip: `vis:ip:${month}:${ipHash}`,
  };
}

export async function visibilityQuota(env, now = new Date()) {
  const { monthlyCap } = visibilityLimits(env);
  const used = await readInt(env.TOOLS_KV, `vis:count:${monthKey(now)}`);
  return {
    limit: monthlyCap,
    used: Math.min(used, monthlyCap),
    remaining: Math.max(0, monthlyCap - used),
    resetsOn: nextMonthStart(now),
  };
}

/**
 * Checks every limit and, if all pass, counts the run against all three.
 * Returns { ok: true, release } or { ok: false, reason, quota }.
 */
export async function reserveVisibilityRun(env, { email, ip }, now = new Date()) {
  const kv = env.TOOLS_KV;
  const limits = visibilityLimits(env);
  const month = monthKey(now);
  const [emailHash, ipHash] = await Promise.all([
    sha256Hex(`email:${email}`),
    sha256Hex(`ip:${ip || "unknown"}`),
  ]);
  const keys = visKeys(month, emailHash, ipHash);
  const [g, e, i] = await Promise.all([
    readInt(kv, keys.global),
    readInt(kv, keys.email),
    readInt(kv, keys.ip),
  ]);

  const quota = {
    limit: limits.monthlyCap,
    used: Math.min(g, limits.monthlyCap),
    remaining: Math.max(0, limits.monthlyCap - g),
    resetsOn: nextMonthStart(now),
  };

  if (g >= limits.monthlyCap) return { ok: false, reason: "monthly_cap", quota };
  if (e >= limits.perEmail) return { ok: false, reason: "per_email", quota };
  if (i >= limits.perIp) return { ok: false, reason: "per_ip", quota };

  const ttl = 40 * DAY; // outlives the month, then KV cleans up
  await Promise.all([
    writeInt(kv, keys.global, g + 1, ttl),
    writeInt(kv, keys.email, e + 1, ttl),
    writeInt(kv, keys.ip, i + 1, ttl),
  ]);
  quota.used = Math.min(g + 1, limits.monthlyCap);
  quota.remaining = Math.max(0, limits.monthlyCap - g - 1);

  // Give the slot back if the run never reached a result (API down, refusal,
  // unparseable answer). Re-reads so it does not clobber a concurrent run.
  const release = async () => {
    const [g2, e2, i2] = await Promise.all([
      readInt(kv, keys.global),
      readInt(kv, keys.email),
      readInt(kv, keys.ip),
    ]);
    await Promise.all([
      writeInt(kv, keys.global, g2 - 1, ttl),
      writeInt(kv, keys.email, e2 - 1, ttl),
      writeInt(kv, keys.ip, i2 - 1, ttl),
    ]);
  };

  return { ok: true, release, quota };
}

// ---------------------------------------------------------------------------
// Messaging score: per-IP hourly limit. No model cost, but each run fetches a
// third-party page, so it should not become a free crawler.

export async function hitHourlyLimit(env, bucket, ip, limit, now = new Date()) {
  const kv = env.TOOLS_KV;
  const key = `${bucket}:${hourKey(now)}:${await sha256Hex(`ip:${ip || "unknown"}`)}`;
  const n = await readInt(kv, key);
  if (n >= limit) return true;
  await kv.put(key, String(n + 1), { expirationTtl: 2 * 3600 });
  return false;
}
