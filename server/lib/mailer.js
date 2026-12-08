// Emails AI visibility results through the same Google Apps Script web app that
// sends Growth Audit reports (PUBLIC_AUDIT_ENDPOINT). Off unless
// VISIBILITY_EMAIL_SECRET is set, which must match the script's VIS_SECRET
// property: an older script without the visibility branch would otherwise
// treat the post as an empty audit and email a 0/50 report.

export function resultsEmailEnabled(env) {
  return Boolean(env.VISIBILITY_EMAIL_SECRET && env.PUBLIC_AUDIT_ENDPOINT);
}

export async function emailVisibilityResult(env, { email, brand, domain, category, result, reportUrl }, fetchImpl = fetch) {
  if (!resultsEmailEnabled(env)) return { emailed: false, reason: "off" };
  const payload = {
    type: "visibility",
    secret: env.VISIBILITY_EMAIL_SECRET,
    email,
    brand,
    domain,
    category,
    reportUrl: reportUrl || null,
    verdict: result.verdict,
    categoryHits: result.categoryHits,
    categoryTotal: result.categoryTotal,
    ownDomainCited: result.ownDomainCited,
    results: result.results.map((r) => ({
      question: r.question,
      mentioned: r.mentioned,
      position: r.position,
      vendors: r.vendors.slice(0, 8),
    })),
  };
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), 20_000);
  try {
    // text/plain, like the audit page: the script reads postData.contents either way.
    const res = await fetchImpl(env.PUBLIC_AUDIT_ENDPOINT, {
      method: "POST",
      headers: { "content-type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
      redirect: "follow",
      signal: ac.signal,
    });
    const data = await res.json().catch(() => ({}));
    return { emailed: Boolean(data.emailed), reason: data.reason || data.error || null };
  } catch (err) {
    return { emailed: false, reason: String(err?.message || err) };
  } finally {
    clearTimeout(timer);
  }
}
