import type { APIRoute } from "astro";
import { BUSINESS, PRICING_POLICY, services, currentAvailability } from "../lib/agent-info";

// Machine-readable summary for buyers' agents and AI assistants. Described by
// /.well-known/openapi.json. Read-only: booking stays on the human booking page.
export const GET: APIRoute = () =>
  new Response(
    JSON.stringify(
      {
        ...BUSINESS,
        pricingPolicy: PRICING_POLICY,
        availability: currentAvailability(),
        services,
        updated: new Date().toISOString().slice(0, 10),
      },
      null,
      2,
    ),
    { headers: { "Content-Type": "application/json; charset=utf-8" } },
  );
