// Renders an AI visibility report. Used by the tool page (fresh result) and the
// shared report page (/tools/ai-visibility/report/?id=...), so both read the same.
// Everything visitor- or model-supplied goes in via textContent, never innerHTML.

export type Report = {
  brand: string;
  domain: string;
  category: string;
  verdict: "visible" | "patchy" | "invisible";
  categoryHits: number;
  categoryTotal: number;
  ownDomainCited: number;
  results: { question: string; answer: string; vendors: string[]; mentioned: boolean; position: number | null; kind: string }[];
  sources: { url: string; title?: string }[];
  createdAt?: string;
  reportId?: string;
  emailing?: boolean;
};

const VERDICT = {
  visible: ["You're on the list", "AI recommended you every time a buyer asked about your category. Now check where you rank and how it describes you."],
  patchy: ["You're on some lists", "AI recommended you for some buyer questions and left you out of others. That gap is where competitors win the shortlist."],
  invisible: ["You're not on the list yet", "When buyers asked about your category, AI recommended other vendors. Your brand didn't come up."],
} as const;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

const clean = (s: string) => String(s || "").replace(/\*\*|__|`/g, "").replace(/\s+/g, " ").trim();

function isYou(vendor: string, brand: string) {
  const v = vendor.toLowerCase();
  const b = brand.toLowerCase();
  return v.includes(b) || b.includes(v);
}

function hostOf(u: string) {
  try {
    return new URL(u).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function safeLink(url: string, text: string) {
  const a = el("a", "", text);
  try {
    const u = new URL(url);
    if (u.protocol === "https:" || u.protocol === "http:") {
      a.href = u.href;
      a.target = "_blank";
      a.rel = "noopener nofollow";
    }
  } catch {}
  return a;
}

export function renderReport(root: HTMLElement, data: Report, opts: { actions?: HTMLElement } = {}) {
  root.replaceChildren();
  const card = el("article", "tool-card vr");
  const [title, blurb] = VERDICT[data.verdict] || ["Your result", ""];

  // Header
  const head = el("header", "vr-head");
  head.append(el("p", "vr-kicker", `AI visibility report · ${data.brand}`));
  head.append(el("span", "tool-band" + (data.verdict === "visible" ? "" : " is-low"), title));
  head.append(el("h2", "vr-title", `${data.brand} came up in ${data.categoryHits} of ${data.categoryTotal} buyer questions about ${data.category}.`));
  head.append(el("p", "vr-blurb", blurb));
  const date = data.createdAt ? new Date(data.createdAt) : new Date();
  head.append(el("p", "vr-meta", `${data.domain} · checked ${date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })} · answers from Claude with live web search`));
  card.append(head);

  if (opts.actions) card.append(opts.actions);

  // At a glance
  const best = data.results.filter((r) => r.kind === "category" && r.mentioned && r.position).map((r) => r.position as number);
  const stats = el("div", "vr-stats");
  const stat = (num: string, label: string, good: boolean) => {
    const s = el("div", "vr-stat" + (good ? "" : " is-low"));
    s.append(el("p", "vr-stat-num", num), el("p", "vr-stat-label", label));
    return s;
  };
  stats.append(
    stat(`${data.categoryHits}/${data.categoryTotal}`, "category questions that named you", data.categoryHits > 0),
    stat(best.length ? `#${Math.min(...best)}` : "None", "your best spot when buyers asked about the category", best.length > 0),
    stat(String(data.ownDomainCited), `times ${data.domain} was used as a source`, data.ownDomainCited > 0)
  );
  card.append(stats);

  // Questions
  card.append(el("h3", "vr-section", "What AI told your buyers"));
  data.results.forEach((r, i) => {
    const q = el("section", "vr-q");
    const top = el("div", "vr-q-top");
    top.append(el("span", "vr-q-num", `Question ${i + 1}`));
    top.append(el("span", `tool-chip ${r.mentioned ? "is-yes" : "is-no"}`, r.mentioned ? (r.position ? `You were #${r.position}` : "You were named") : "You weren't named"));
    q.append(top);
    q.append(el("h4", "vr-q-question", `“${r.question}”`));

    if (r.vendors?.length) {
      q.append(el("p", "vr-label", "Who got recommended, in order"));
      const ol = el("ol", "vr-vendors");
      r.vendors.slice(0, 10).forEach((v) => {
        const li = el("li", isYou(v, data.brand) ? "is-you" : "", v);
        ol.append(li);
      });
      q.append(ol);
    }

    q.append(el("p", "vr-label", "The answer"));
    q.append(el("p", "vr-answer", clean(r.answer)));
    card.append(q);
  });

  // Sources, grouped by site
  if (data.sources?.length) {
    const bySite = new Map<string, { url: string; title?: string }[]>();
    for (const s of data.sources) {
      const h = hostOf(s.url);
      if (!h) continue;
      if (!bySite.has(h)) bySite.set(h, []);
      bySite.get(h)!.push(s);
    }
    const sites = [...bySite.entries()].sort((a, b) => b[1].length - a[1].length);
    card.append(el("h3", "vr-section", "Where AI got its information"));
    card.append(el("p", "vr-note", `${sites.length} sites shaped these answers. These are the pages to get your brand onto.`));
    const ul = el("ul", "vr-sites");
    sites.forEach(([host, pages]) => {
      const li = el("li");
      const you = host === data.domain.replace(/^www\./, "") || host.endsWith("." + data.domain);
      if (you) li.className = "is-you";
      const name = el("span", "vr-site-name", host);
      li.append(name);
      li.append(el("span", "vr-site-count", pages.length === 1 ? "1 page" : `${pages.length} pages`));
      const links = el("div", "vr-site-pages");
      pages.slice(0, 3).forEach((p) => links.append(safeLink(p.url, clean(p.title || p.url))));
      li.append(links);
      ul.append(li);
    });
    card.append(ul);
  }

  card.append(el("p", "vr-foot", "This shows what Claude says when it searches the web right now. ChatGPT, Perplexity and Gemini may answer a little differently, so treat it as a good first look."));

  root.append(card);
}

// Download = the browser's own "Save as PDF", with a print stylesheet that keeps only the report.
export function printReport() {
  document.body.classList.add("vr-printing");
  window.addEventListener("afterprint", () => document.body.classList.remove("vr-printing"), { once: true });
  window.print();
}
