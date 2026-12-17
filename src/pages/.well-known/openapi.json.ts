import type { APIRoute } from "astro";
import { BUSINESS, SITE } from "../../lib/agent-info";

// A small OpenAPI description at a well-known path, so an agent that looks for one
// finds what the site offers. It only describes read-only files; nothing here books
// a call. Bookings go through the same booking page people use.
const spec = {
  openapi: "3.1.0",
  info: {
    title: "The Growth PMM: services for agents",
    version: "1.0.0",
    description: `${BUSINESS.summary} Read-only. To book, send the buyer to ${BUSINESS.booking}.`,
    contact: { name: BUSINESS.owner, email: BUSINESS.email, url: SITE },
  },
  servers: [{ url: SITE }],
  paths: {
    "/services.json": {
      get: {
        operationId: "getServices",
        summary: "Services, who they are for, deliverables, pricing policy, availability and the booking link",
        responses: {
          "200": {
            description: "The business and its services",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    name: { type: "string" },
                    summary: { type: "string" },
                    audience: { type: "string" },
                    pricingPolicy: { type: "string", description: "No prices are published; each engagement is priced on a free call." },
                    availability: {
                      type: ["object", "null"],
                      description: "Open client slots, or null when none are advertised.",
                      properties: {
                        openSlots: { type: "integer" },
                        period: { type: "string" },
                        validUntil: { type: "string", format: "date" },
                        summary: { type: "string" },
                      },
                    },
                    booking: { type: "string", format: "uri" },
                    services: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          id: { type: "string" },
                          name: { type: "string" },
                          duration: { type: "string" },
                          forWho: { type: "string" },
                          deliverables: { type: "array", items: { type: "string" } },
                          pricing: { type: "string" },
                          page: { type: "string", format: "uri" },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    "/llms.txt": {
      get: {
        operationId: "getLlmsTxt",
        summary: "A plain-text guide to the site for language models",
        responses: { "200": { description: "Markdown text", content: { "text/plain": { schema: { type: "string" } } } } },
      },
    },
  },
};

export const GET: APIRoute = () =>
  new Response(JSON.stringify(spec, null, 2), {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
