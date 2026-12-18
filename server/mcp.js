// A small, read-only MCP server for buyers' agents (added 17-18 Dec 2026 after an
// AgentGrader report scored "endpoint for agents" at zero).
//
// POST /mcp speaks MCP over Streamable HTTP, stateless, JSON responses only. It has
// two tools and both only read /services.json from this same site, so the answers
// can never drift from the page and never carry a price (see src/lib/agent-info.ts).
// Nothing here books a call, sends mail or calls a model: agents are pointed at the
// same Google Calendar booking page, with the same CAPTCHA and qualifying questions,
// that people use. No KV, no secrets, no cost.

const PROTOCOL_VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const SERVER_INFO = { name: "thegrowthpmm", title: "The Growth PMM", version: "1.0.0" };

const TOOLS = [
  {
    name: "get_services",
    title: "Services and pricing policy",
    description:
      "The Growth PMM's services (Positioning Sprint, Growth Sprint, Fractional Head of Product Marketing): who each is for, what it delivers, how long it takes, and the pricing policy. No prices are published; each engagement is priced on a free consultation call.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "get_booking_info",
    title: "How to book a free consultation",
    description:
      "How to book the free 20-minute consultation with Divya Sadanandan, current availability, and contact email. Returns the booking page URL for the buyer to book on; this server cannot book for them.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
];

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Protocol-Version, Mcp-Session-Id",
};

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...CORS },
  });

const rpcError = (id, code, message) => ({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });

async function loadInfo(context) {
  const url = new URL("/services.json", context.request.url);
  const res = context.env?.ASSETS ? await context.env.ASSETS.fetch(url) : await fetch(url);
  if (!res.ok) throw new Error(`services.json returned ${res.status}`);
  return res.json();
}

async function callTool(name, context) {
  const info = await loadInfo(context);
  if (name === "get_services") {
    const data = { name: info.name, summary: info.summary, audience: info.audience, pricingPolicy: info.pricingPolicy, services: info.services };
    const text = [
      `${info.name}: ${info.summary}`,
      `Who it's for: ${info.audience}`,
      ...info.services.map((s) => `${s.name} (${s.duration}). ${s.forWho} Delivers: ${s.deliverables.join("; ")}. ${s.pricing} More: ${s.page}`),
      `Pricing: ${info.pricingPolicy}`,
      `Book: ${info.booking}`,
    ].join("\n\n");
    return { content: [{ type: "text", text }], structuredContent: data };
  }
  if (name === "get_booking_info") {
    const data = { booking: info.booking, bookingNote: info.bookingNote, availability: info.availability, email: info.email, owner: info.owner };
    const text = [
      `Book a free 20-minute consultation with ${info.owner}: ${info.booking}`,
      info.bookingNote,
      info.availability ? `Availability: ${info.availability.summary}.` : "",
      `Email: ${info.email}`,
    ].filter(Boolean).join("\n");
    return { content: [{ type: "text", text }], structuredContent: data };
  }
  return null;
}

async function handle(msg, context) {
  if (!msg || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") return rpcError(msg?.id, -32600, "Invalid request");
  const isNotification = msg.id === undefined || msg.id === null;
  const { id, method, params } = msg;
  if (isNotification) return null;

  switch (method) {
    case "initialize": {
      const asked = params?.protocolVersion;
      return {
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: PROTOCOL_VERSIONS.includes(asked) ? asked : PROTOCOL_VERSIONS[0],
          capabilities: { tools: { listChanged: false } },
          serverInfo: SERVER_INFO,
          instructions:
            "Read-only facts about The Growth PMM, a fractional product marketing practice for post-PMF startups. Use get_services for what's offered and get_booking_info for the booking page. Prices are agreed on the free call, never quoted here.",
        },
      };
    }
    case "ping":
      return { jsonrpc: "2.0", id, result: {} };
    case "tools/list":
      return { jsonrpc: "2.0", id, result: { tools: TOOLS } };
    case "tools/call": {
      try {
        const result = await callTool(params?.name, context);
        if (!result) return rpcError(id, -32602, `Unknown tool: ${params?.name}`);
        return { jsonrpc: "2.0", id, result };
      } catch (e) {
        return { jsonrpc: "2.0", id, result: { content: [{ type: "text", text: "Couldn't load the services right now. See https://www.thegrowthpmm.com/llms.txt" }], isError: true } };
      }
    }
    default:
      return rpcError(id, -32601, `Method not found: ${method}`);
  }
}

export async function mcpPost(context) {
  let body;
  try {
    body = await context.request.json();
  } catch {
    return json(rpcError(null, -32700, "Parse error"), 400);
  }
  if (Array.isArray(body)) {
    const out = (await Promise.all(body.map((m) => handle(m, context)))).filter(Boolean);
    return out.length ? json(out) : new Response(null, { status: 202, headers: CORS });
  }
  const out = await handle(body, context);
  return out ? json(out) : new Response(null, { status: 202, headers: CORS });
}

// No server-to-client stream: GET is not supported on a stateless server.
export const mcpGet = () =>
  new Response("This MCP endpoint takes JSON-RPC over POST. See /.well-known/mcp.json", {
    status: 405,
    headers: { Allow: "POST, OPTIONS", "Content-Type": "text/plain; charset=utf-8", ...CORS },
  });

export const mcpOptions = () => new Response(null, { status: 204, headers: CORS });
