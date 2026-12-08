// The work-email gate for the AI visibility check.
//
// "Work email" is enforced three ways: the address must be well formed, its
// domain must not be a free or disposable mailbox provider, and the domain
// must publish MX records (so it can receive mail at all). None of this proves
// the visitor owns the inbox; the per-email and per-IP limits plus the global
// monthly cap are what protect the API budget.

const FREE_OR_DISPOSABLE = new Set([
  // free webmail
  "gmail.com", "googlemail.com", "yahoo.com", "yahoo.co.in", "yahoo.co.uk", "ymail.com",
  "rocketmail.com", "outlook.com", "hotmail.com", "hotmail.co.uk", "live.com", "live.in",
  "msn.com", "aol.com", "icloud.com", "me.com", "mac.com", "proton.me", "protonmail.com",
  "pm.me", "tutanota.com", "tuta.io", "gmx.com", "gmx.de", "gmx.net", "web.de", "mail.com",
  "zoho.com", "zohomail.com", "zohomail.in", "yandex.com", "yandex.ru", "mail.ru", "inbox.com",
  "fastmail.com", "hey.com", "rediffmail.com", "qq.com", "163.com", "126.com", "sina.com",
  "naver.com", "hanmail.net", "seznam.cz", "libero.it", "orange.fr", "wanadoo.fr",
  "laposte.net", "free.fr", "t-online.de", "btinternet.com", "comcast.net", "verizon.net",
  "att.net", "sbcglobal.net", "bellsouth.net", "cox.net", "earthlink.net", "duck.com",
  // disposable
  "mailinator.com", "guerrillamail.com", "guerrillamail.info", "sharklasers.com",
  "10minutemail.com", "tempmail.com", "temp-mail.org", "trashmail.com", "yopmail.com",
  "getnada.com", "maildrop.cc", "dispostable.com", "throwawaymail.com", "fakeinbox.com",
  "mailnesia.com", "mintemail.com", "mohmal.com", "emailondeck.com", "tempail.com",
  "spamgourmet.com", "burnermail.io", "33mail.com", "anonaddy.com", "simplelogin.com",
]);

const EMAIL_RE = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;

export function normaliseEmail(raw) {
  return String(raw || "").trim().toLowerCase();
}

/** Synchronous checks. Returns null if fine, or a visitor-facing message. */
export function checkEmailShape(email) {
  if (!email) return "Enter your work email.";
  if (email.length > 254 || !EMAIL_RE.test(email)) return "That email address doesn't look right.";
  const domain = email.split("@")[1];
  if (FREE_OR_DISPOSABLE.has(domain)) {
    return "Use your work email. Personal and disposable addresses can't run this check.";
  }
  return null;
}

/** Does the domain accept mail? Uses DNS over HTTPS. Fails open on DNS outage. */
export async function domainHasMx(domain, fetchImpl = fetch) {
  try {
    const res = await fetchImpl(
      `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=MX`,
      { headers: { accept: "application/dns-json" }, signal: AbortSignal.timeout(3000) }
    );
    if (!res.ok) return true;
    const body = await res.json();
    if (body.Status === 3) return false; // NXDOMAIN
    return (body.Answer || []).some((a) => a.type === 15);
  } catch {
    return true;
  }
}
