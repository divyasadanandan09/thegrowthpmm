// Rule-based homepage messaging score. No model calls: every point below comes
// from a rule a founder can read and argue with, which is the point. The score
// says where the hero copy is vague; the call is where we talk about why.
//
// Input is either a fetched HTML page or pasted hero copy. Both are reduced to
// the same shape ({ headline, subhead, ctas, title, metaDescription,
// heroText, pageText, h1Count }) and scored by the same rules.

// --------------------------------------------------------------------------
// HTML extraction (regex, not a DOM: it runs in the Worker and in node tests)

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", mdash: "-", ndash: "-", rsquo: "'", lsquo: "'", rdquo: '"', ldquo: '"', hellip: "..." };

export function decodeEntities(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === "#") {
      const code = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : " ";
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

export function stripTags(html) {
  return decodeEntities(html.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
}

function firstMatch(html, re) {
  const m = html.match(re);
  return m ? stripTags(m[1]) : "";
}

function metaContent(html, name) {
  const re = new RegExp(
    `<meta[^>]+(?:name|property)\\s*=\\s*["']${name}["'][^>]*>`,
    "i"
  );
  const tag = html.match(re)?.[0];
  if (!tag) return "";
  const c = tag.match(/content\s*=\s*"([^"]*)"|content\s*=\s*'([^']*)'/i);
  return c ? decodeEntities(c[1] ?? c[2]).trim() : "";
}

export function extractFromHtml(rawHtml) {
  const html = rawHtml
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|template|svg)\b[\s\S]*?<\/\1>/gi, " ");

  const title = firstMatch(html, /<title[^>]*>([\s\S]*?)<\/title>/i);
  const metaDescription = metaContent(html, "description") || metaContent(html, "og:description");

  const body = html.match(/<body[^>]*>([\s\S]*)<\/body>/i)?.[1] ?? html;
  const h1s = [...body.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];
  const h1Count = h1s.length;
  const headline = h1s.length ? stripTags(h1s[0][1]) : "";

  // The hero is whatever follows the first H1, up to ~4000 chars of markup or
  // the next section, whichever comes first.
  let hero = "";
  if (h1s.length) {
    const start = h1s[0].index + h1s[0][0].length;
    hero = body.slice(start, start + 6000);
    const cut = hero.search(/<\/section>|<section\b|<h2\b/i);
    if (cut > 200) hero = hero.slice(0, cut);
  }

  // Subhead: the first paragraph-ish block after the H1 with a real sentence.
  let subhead = "";
  for (const m of hero.matchAll(/<(p|h2|h3|div|span)\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
    const t = stripTags(m[2]);
    if (t.split(/\s+/).length >= 5 && t.length <= 400) {
      subhead = t;
      break;
    }
  }

  // CTAs: buttons, and links styled as buttons, inside the hero; fall back to
  // the first such element on the page.
  const ctaRe = /<(a|button)\b([^>]*)>([\s\S]*?)<\/\1>/gi;
  const looksLikeCta = (tag, attrs) =>
    tag.toLowerCase() === "button" || /class\s*=\s*["'][^"']*(btn|button|cta)/i.test(attrs) || /role\s*=\s*["']button/i.test(attrs);
  const collect = (src) =>
    [...src.matchAll(ctaRe)]
      .filter((m) => looksLikeCta(m[1], m[2]))
      .map((m) => stripTags(m[3]))
      .filter((t) => t && t.length <= 60);
  let ctas = collect(hero);
  if (!ctas.length) ctas = collect(body).slice(0, 3);

  const heroText = [headline, stripTags(hero)].filter(Boolean).join(". ");
  const pageText = stripTags(body);

  return { source: "url", title, metaDescription, headline, subhead, ctas, heroText, pageText, h1Count };
}

export function extractFromPaste({ headline = "", subhead = "", cta = "" } = {}) {
  const h = String(headline).trim().slice(0, 300);
  const s = String(subhead).trim().slice(0, 1000);
  const c = String(cta).trim().slice(0, 80);
  return {
    source: "paste",
    title: "",
    metaDescription: "",
    headline: h,
    subhead: s,
    ctas: c ? [c] : [],
    heroText: [h, s].filter(Boolean).join(". "),
    pageText: "",
    h1Count: h ? 1 : 0,
  };
}

// --------------------------------------------------------------------------
// Rules

const BUZZWORDS = [
  "revolutionize", "revolutionise", "revolutionary", "seamless", "seamlessly", "cutting-edge",
  "next-gen", "next-generation", "unlock", "unleash", "empower", "empowering", "leverage",
  "synergy", "synergies", "world-class", "best-in-class", "innovative", "innovation",
  "all-in-one", "supercharge", "game-changer", "game-changing", "robust", "holistic",
  "end-to-end", "transform", "transformative", "disrupt", "disruptive", "elevate",
  "streamline", "reimagine", "reimagined", "paradigm", "state-of-the-art", "turnkey",
  "frictionless", "mission-critical", "scalable solution", "solutions", "one-stop",
  "future-proof", "ai-powered", "powered by ai", "harness", "effortless", "effortlessly",
];

const GENERIC_CTAS = [
  "learn more", "get started", "submit", "click here", "read more", "sign up", "start now",
  "contact us", "contact", "discover more", "find out more", "explore", "see more", "go",
  "try it", "try now", "join now", "request a demo", "book a demo", "get a demo",
];

const AUDIENCE_WORDS = [
  "teams", "founders", "founder", "startups", "startup", "companies", "businesses",
  "developers", "engineers", "marketers", "sales teams", "agencies", "creators",
  "enterprises", "enterprise", "smbs", "smb", "retailers", "brands", "clinics", "hospitals",
  "doctors", "schools", "teachers", "students", "restaurants", "freelancers", "recruiters",
  "hr teams", "finance teams", "cfos", "ctos", "ceos", "product managers", "pms", "designers",
  "operators", "ecommerce", "e-commerce", "saas", "b2b", "lenders", "banks", "fintechs",
  "landlords", "property managers", "accountants", "lawyers", "law firms", "nonprofits",
];

const OUTCOME_WORDS = [
  "save", "saves", "cut", "cuts", "reduce", "reduces", "grow", "grows", "increase", "increases",
  "close", "closes", "ship", "ships", "launch", "launches", "win", "wins", "get paid",
  "faster", "fewer", "less", "more", "without", "in minutes", "in days", "hours", "per cent",
  "percent", "revenue", "pipeline", "conversion", "churn", "retention", "hire", "book",
  "stop", "never", "finally", "instantly", "double", "halve", "lower", "higher", "turns",
  "turn", "make", "makes", "know", "find", "fix", "catch", "track", "prove",
];

const PROOF_RE = /(\d[\d,.]*\s?(%|x\b|\+|k\b|m\b|million|billion|customers|users|teams|companies|reviews|stars|downloads))|trusted by|used by|loved by|customers|case stud|testimonial|rated \d|★|g2|capterra|soc 2|backed by/i;

function words(s) {
  return (s.toLowerCase().match(/[a-z0-9][a-z0-9'’-]*/g) || []);
}

function containsPhrase(text, phrase) {
  const t = ` ${text.toLowerCase().replace(/[^a-z0-9'+-]+/g, " ")} `;
  return t.includes(` ${phrase} `);
}

function sentences(s) {
  return s.split(/(?<=[.!?])\s+/).map((x) => x.trim()).filter((x) => words(x).length > 0);
}

function rule(id, label, max) {
  return { id, label, max, points: 0, status: "fail", detail: "", fix: "" };
}

function grade(r, points, detail, fix = "") {
  r.points = Math.max(0, Math.min(r.max, Math.round(points)));
  r.status = r.points >= r.max ? "pass" : r.points > 0 ? "warn" : "fail";
  r.detail = detail;
  r.fix = r.status === "pass" ? "" : fix;
  return r;
}

export function scoreMessaging(x) {
  const out = [];
  const heroCopy = [x.headline, x.subhead].filter(Boolean).join(" ");

  // 1. Headline exists, and there is exactly one H1
  {
    const r = rule("headline_present", "There is one clear headline", 10);
    if (!x.headline) grade(r, 0, "No headline found.", "Put your main promise in a single H1 at the top of the page.");
    else if (x.source === "url" && x.h1Count > 1)
      grade(r, 6, `Found ${x.h1Count} H1 headings. Visitors and search engines read the first one as the point of the page.`, "Keep one H1 and turn the others into H2s.");
    else grade(r, 10, `"${x.headline}"`);
    out.push(r);
  }

  // 2. Headline length
  {
    const r = rule("headline_length", "The headline is short enough to read in a glance", 10);
    const n = words(x.headline).length;
    if (!n) grade(r, 0, "No headline to measure.", "Write a headline of 4 to 12 words.");
    else if (n >= 4 && n <= 12) grade(r, 10, `${n} words.`);
    else if (n < 4) grade(r, 4, `${n} words. Short enough, but probably too short to say what you do.`, "Say what changes for the customer in 4 to 12 words.");
    else if (n <= 16) grade(r, 6, `${n} words. Readable, but people skim past the end.`, "Cut to 12 words or fewer. Move detail into the subhead.");
    else grade(r, 2, `${n} words. That is a paragraph, not a headline.`, "Cut to 12 words or fewer. Move detail into the subhead.");
    out.push(r);
  }

  // 3. Plain language
  {
    const r = rule("plain_language", "It avoids buzzwords", 15);
    const found = BUZZWORDS.filter((b) => containsPhrase(heroCopy, b));
    if (!heroCopy) grade(r, 0, "No hero copy to check.", "Add a headline and subhead.");
    else if (!found.length) grade(r, 15, "No buzzwords in the headline or subhead.");
    else
      grade(
        r,
        15 - found.length * 5,
        `Found: ${found.map((f) => `"${f}"`).join(", ")}. Every competitor can claim these, so they tell a buyer nothing.`,
        "Replace each one with the specific thing that changes for the customer."
      );
    out.push(r);
  }

  // 4. Subhead explains what it is
  {
    const r = rule("subhead", "A subhead explains what you actually do", 10);
    const n = words(x.subhead).length;
    if (!n) grade(r, 0, "No subhead found under the headline.", "Add one sentence under the headline that says what the product is and how it works.");
    else if (x.subhead.toLowerCase() === x.headline.toLowerCase()) grade(r, 2, "The subhead repeats the headline.", "Use the subhead to explain how, not to restate what.");
    else if (n <= 35) grade(r, 10, `${n} words: "${x.subhead.slice(0, 160)}${x.subhead.length > 160 ? "..." : ""}"`);
    else grade(r, 5, `${n} words. It's there, but it reads like body copy.`, "Keep the subhead to one or two sentences, under 35 words.");
    out.push(r);
  }

  // 5. Audience named
  {
    const r = rule("audience", "It names who it's for", 10);
    const lower = heroCopy.toLowerCase();
    const named = AUDIENCE_WORDS.filter((w) => containsPhrase(lower, w));
    const forPhrase = /\bfor (?:your |the |busy |growing |small |modern )?[a-z-]+/i.test(heroCopy) && !/\bfor (?:you|free|everyone|all|anyone|less|more)\b/i.test(heroCopy);
    if (named.length) grade(r, 10, `Names the audience: ${named.slice(0, 3).join(", ")}.`);
    else if (forPhrase) grade(r, 6, "There's a \"for ...\" phrase, but no recognisable buyer.", "Name the buyer in words they'd use about themselves: \"for B2B SaaS founders\", \"for clinic owners\".");
    else grade(r, 0, "A visitor can't tell if this is for them.", "Name the buyer in the headline or subhead.");
    out.push(r);
  }

  // 6. Outcome language
  {
    const r = rule("outcome", "It promises an outcome", 15);
    const hasNumber = /\d/.test(heroCopy);
    const verbs = OUTCOME_WORDS.filter((w) => containsPhrase(heroCopy, w));
    const inHeadline = OUTCOME_WORDS.some((w) => containsPhrase(x.headline, w)) || /\d/.test(x.headline);
    if (!heroCopy) grade(r, 0, "No hero copy to check.", "Lead with what the customer gets.");
    else if (inHeadline && (hasNumber || verbs.length >= 2)) grade(r, 15, "The headline leads with a result" + (hasNumber ? ", and there's a number to back it." : "."));
    else if (inHeadline || verbs.length) grade(r, 9, "There's outcome language, but it's soft or buried below the headline.", "Put the result in the headline, and make it concrete: a number, a timeframe, or a before and after.");
    else grade(r, 0, "The copy describes the product, not what changes for the customer.", "Rewrite the headline around the result the customer gets.");
    out.push(r);
  }

  // 7. Reader focus
  {
    const r = rule("reader_focus", "It talks about the reader more than itself", 10);
    const w = words(x.heroText || heroCopy);
    const you = w.filter((t) => ["you", "your", "you're", "yours", "you'll", "you’ve", "you've", "you’re", "you’ll"].includes(t)).length;
    const we = w.filter((t) => ["we", "our", "us", "we're", "we’re", "ours", "we've", "we’ve"].includes(t)).length;
    if (!w.length) grade(r, 0, "No hero copy to check.", "Write to the reader as \"you\".");
    else if (you >= we && you > 0) grade(r, 10, `"you/your" ${you}, "we/our" ${we}.`);
    else if (you === 0 && we === 0) grade(r, 6, "Neither \"you\" nor \"we\" appears. Neutral, but distant.", "Address the reader directly. \"You\" copy converts better than product description.");
    else grade(r, 3, `"we/our" ${we}, "you/your" ${you}. The page is talking about itself.`, "Rewrite the sentences that start with \"We\" so they start with what the reader gets.");
    out.push(r);
  }

  // 8. Specific CTA
  {
    const r = rule("cta", "The main button says what happens next", 10);
    const cta = x.ctas[0] || "";
    const generic = GENERIC_CTAS.includes(cta.toLowerCase().replace(/[^a-z ]/g, "").trim());
    if (!cta) grade(r, x.source === "paste" ? 0 : 2, "No button found near the headline.", "Add one primary button under the headline, labelled with what the visitor gets.");
    else if (generic) grade(r, 4, `"${cta}" could sit on any website.`, "Say what the click gets them: \"Get my free audit\", \"See pricing\", \"Book a 20-minute call\".");
    else grade(r, 10, `"${cta}"`);
    out.push(r);
  }

  // 9. Proof near the top (URL mode only)
  if (x.source === "url") {
    const r = rule("proof", "There's proof near the top", 5);
    const top = x.pageText.slice(0, Math.max(1500, Math.floor(x.pageText.length * 0.3)));
    const m = top.match(PROOF_RE);
    if (m) grade(r, 5, `Found a proof signal near the top: "${m[0].trim()}".`);
    else grade(r, 0, "No numbers, customer names or reviews in the first screenful.", "Put one hard number or recognisable customer right under the hero.");
    out.push(r);
  }

  // 10. Meta description (URL mode only)
  if (x.source === "url") {
    const r = rule("meta", "Search and AI previews have a clear description", 5);
    const n = x.metaDescription.length;
    if (!n) grade(r, 0, "No meta description. Google and AI tools will write their own.", "Add a 70 to 160 character description that restates the headline's promise.");
    else if (n < 70) grade(r, 3, `${n} characters. Short enough to waste the space.`, "Use 70 to 160 characters.");
    else if (n > 160) grade(r, 3, `${n} characters. It will be cut off in results.`, "Trim to 160 characters.");
    else grade(r, 5, `${n} characters.`);
    out.push(r);
  }

  // 11. Readability
  {
    const r = rule("readability", "Sentences are short", 5);
    const ss = sentences(heroCopy);
    if (!ss.length) grade(r, 0, "No sentences to measure.", "Write short sentences.");
    else {
      const avg = ss.reduce((a, s) => a + words(s).length, 0) / ss.length;
      if (avg <= 20) grade(r, 5, `Average ${avg.toFixed(0)} words a sentence.`);
      else grade(r, avg <= 28 ? 3 : 1, `Average ${avg.toFixed(0)} words a sentence.`, "Break long sentences up. Aim for under 20 words.");
    }
    out.push(r);
  }

  const max = out.reduce((a, r) => a + r.max, 0);
  const points = out.reduce((a, r) => a + r.points, 0);
  const score = max ? Math.round((points / max) * 100) : 0;
  const band = score >= 80 ? "sharp" : score >= 60 ? "clear-ish" : score >= 40 ? "vague" : "lost";

  return {
    score,
    band,
    checks: out,
    extracted: {
      source: x.source,
      title: x.title,
      headline: x.headline,
      subhead: x.subhead,
      cta: x.ctas[0] || "",
      metaDescription: x.metaDescription,
    },
  };
}
