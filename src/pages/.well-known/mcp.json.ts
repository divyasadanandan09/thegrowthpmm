import type { APIRoute } from "astro";
import { BUSINESS, SITE } from "../../lib/agent-info";

// MCP discovery. Points agents at the read-only server at /mcp (server/mcp.js).
const card = {
  name: "thegrowthpmm",
  title: BUSINESS.name,
  version: "1.0.0",
  description: `${BUSINESS.summary} Read-only: services, pricing policy, availability and the booking link.`,
  websiteUrl: SITE,
  endpoint: `${SITE}/mcp`,
  transport: { type: "streamable-http", url: `${SITE}/mcp` },
  remotes: [{ type: "streamable-http", url: `${SITE}/mcp` }],
  authentication: { required: false },
  capabilities: { tools: { listChanged: false } },
  tools: [
    { name: "get_services", description: "Services, who they're for, deliverables and the pricing policy" },
    { name: "get_booking_info", description: "Booking page for the free 20-minute consultation, availability and email" },
  ],
  contact: { email: BUSINESS.email },
};

export const GET: APIRoute = () =>
  new Response(JSON.stringify(card, null, 2), { headers: { "Content-Type": "application/json; charset=utf-8" } });
