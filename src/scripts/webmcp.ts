// WebMCP (experimental browser API): lets an AI agent running in the visitor's
// browser call two read-only tools instead of scraping the page. Added 26 Dec
// 2026 for Cloudflare's Agent Readiness score. Both tools read /services.json,
// the same no-prices file the MCP server uses. Nothing here books or sends.
// Browsers without the API skip all of this.

type Tool = {
  name: string;
  title: string;
  description: string;
  inputSchema: Record<string, unknown>;
  execute: () => Promise<unknown>;
};

const services = async () => (await fetch("/services.json")).json();
const asText = (data: unknown) => ({ content: [{ type: "text", text: JSON.stringify(data) }] });
const noInput = { type: "object", properties: {}, additionalProperties: false };

const tools: Tool[] = [
  {
    name: "get_services",
    title: "Services and pricing policy",
    description:
      "The Growth PMM's services: who each is for, what it delivers, how long it takes, and the pricing policy. No prices are published; each engagement is priced on a free call.",
    inputSchema: noInput,
    execute: async () => {
      const i = await services();
      return asText({ name: i.name, summary: i.summary, audience: i.audience, pricingPolicy: i.pricingPolicy, services: i.services });
    },
  },
  {
    name: "get_booking_info",
    title: "How to book a free consultation",
    description:
      "How to book the free 20-minute consultation with Divya Sadanandan, current availability and contact email. Returns the booking page URL; it cannot book for you.",
    inputSchema: noInput,
    execute: async () => {
      const i = await services();
      return asText({ booking: i.booking, bookingNote: i.bookingNote, availability: i.availability, email: i.email });
    },
  },
];

function register() {
  const w = window as any;
  const d = document as any;
  const n = navigator as any;
  for (const t of tools) {
    try {
      if (w.toolManager?.registerTool) {
        w.toolManager.registerTool({
          name: t.name,
          title: t.title,
          naturalLanguageProperties: { description: t.description, inputSchema: t.inputSchema },
          annotations: { readOnlyHint: true },
          execute: t.execute,
        });
      } else if (d.modelContext?.registerTool) {
        d.modelContext.registerTool({ ...t, annotations: { readOnlyHint: true } });
      } else if (n.modelContext?.registerTool) {
        n.modelContext.registerTool({ ...t, annotations: { readOnlyHint: true } });
      }
    } catch {
      // An experimental API can change shape; never let it break the page.
    }
  }
}

register();
