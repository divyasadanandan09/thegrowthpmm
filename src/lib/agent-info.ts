import pricing from "../content/pricing.json";
import availability from "../content/availability.json";

// One description of the business for AI assistants and buyers' agents, used by
// /llms.txt, /services.json and /.well-known/openapi.json (added 17 Dec 2026 after
// an AgentGrader report found no llms.txt and no agent description).
//
// Built from pricing.json and availability.json so it can't drift from the page.
// NO PRICES (Divya, 8 Dec 2026): this file never reads a tier's `prices`. Agents get
// the same policy buyers get: priced before we start, agreed on the call.

export const SITE = "https://www.thegrowthpmm.com";
export const BOOKING = "https://calendar.app.google/LXLo1623kmwa7NWr6";
export const EMAIL = "divya@thegrowthpmm.com";

export const PRICING_POLICY =
  "No prices are published. Every engagement has a fixed scope and its price is agreed before work starts, on a free 20-minute consultation call. The Growth Sprint is scoped per engagement.";

const TIER_PAGES: Record<string, string> = {
  "positioning-sprint": `${SITE}/product-marketing-consultant/`,
  "fractional-head-of-product-marketing": `${SITE}/fractional-head-of-product-marketing/`,
};

export const services = pricing.tiers.map((t) => ({
  id: t.id,
  name: t.name,
  duration: t.duration,
  forWho: t.forWho,
  deliverables: t.points,
  pricing: "Priced before we start, agreed on a free 20-minute call.",
  page: TIER_PAGES[t.id] ?? `${SITE}/#how-we-work`,
}));

/**
 * The intake line, or null once it has expired or slots are 0, the same rule the
 * homepage follows. Checked at build, so a deploy after validUntil drops it.
 */
export function currentAvailability() {
  const slots = Number(availability.slots) || 0;
  const until = Date.parse(availability.validUntil + "T23:59:59");
  if (slots <= 0 || !(until >= Date.now())) return null;
  return {
    openSlots: slots,
    period: availability.period,
    validUntil: availability.validUntil,
    summary: `${slots} ${slots === 1 ? "slot" : "slots"} open for ${availability.period}`,
  };
}

export const BUSINESS = {
  name: "The Growth PMM",
  owner: "Divya Sadanandan",
  summary:
    "Fractional product marketing for post-PMF startups. Divya Sadanandan finds what is already driving a startup's growth, builds its positioning, messaging and channels around it, and hands the team a system that keeps working.",
  audience:
    "Founders and CEOs of post-product-market-fit startups (mostly B2B SaaS) with paying customers whose growth has gone flat or unpredictable.",
  background:
    "12+ years in product marketing and growth across fintech, health tech, travel tech and retail (Fi Money, Practo, redBus/MakeMyTrip, Raymond, TCS). Named on the Product Marketing Alliance's Top 100 PMM Influencers and Top Product Marketing Consultants lists.",
  location: "Bengaluru, India. Works with startups in India and worldwide, remotely.",
  website: SITE,
  email: EMAIL,
  booking: BOOKING,
  bookingNote:
    "A Google Calendar booking page. It asks for your 90-day goal and your company so the call starts in the right place.",
};
