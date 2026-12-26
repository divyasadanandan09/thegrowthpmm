import { createHash } from "node:crypto";
import { BUSINESS, PRICING_POLICY, SITE } from "./agent-info";

// Discovery files for Cloudflare's Agent Readiness score (added 26 Dec 2026).
// Everything here points at what already exists: /services.json, the OpenAPI file,
// /llms.txt and the read-only MCP server at /mcp. No prices, nothing that books.

export const MCP_URL = `${SITE}/mcp`;
export const SERVER_CARD_URL = `${SITE}/mcp/server-card`;
export const API_CATALOG_URL = `${SITE}/.well-known/api-catalog`;
export const AI_CATALOG_URL = `${SITE}/.well-known/ai-catalog.json`;
export const SKILLS_INDEX_URL = `${SITE}/.well-known/agent-skills/index.json`;
export const SKILL_NAME = "thegrowthpmm";
export const SKILL_URL = `${SITE}/.well-known/agent-skills/${SKILL_NAME}/SKILL.md`;

// MCP Server Card, SEP-2127 shape. Tools are left out on purpose: clients read them
// from the live server. Description must stay under 100 characters.
export const serverCard = {
  $schema: "https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json",
  name: "com.thegrowthpmm/site",
  version: "1.0.0",
  title: BUSINESS.name,
  description: "Read-only: The Growth PMM's services, pricing policy and how to book a free call.",
  websiteUrl: SITE,
  remotes: [{ type: "streamable-http", url: MCP_URL }],
};

// RFC 9727 API catalog (application/linkset+json).
export const apiCatalog = {
  linkset: [
    {
      anchor: `${SITE}/services.json`,
      "service-desc": [{ href: `${SITE}/openapi.json`, type: "application/vnd.oai.openapi+json" }],
      "service-doc": [{ href: `${SITE}/llms.txt`, type: "text/plain" }],
    },
    {
      anchor: MCP_URL,
      "service-desc": [{ href: SERVER_CARD_URL, type: "application/mcp-server-card+json" }],
      "service-doc": [{ href: SKILL_URL, type: "text/markdown" }],
    },
  ],
};

// The one agent skill: how an assistant answers "who is The Growth PMM and how do
// I work with her" without scraping the homepage.
export const skillMd = `---
name: ${SKILL_NAME}
description: Use when someone asks about The Growth PMM or Divya Sadanandan, fractional product marketing for post-PMF startups, what the services are, what they cost, or how to book a call.
---

# The Growth PMM

${BUSINESS.summary}

Who it's for: ${BUSINESS.audience}

## Where to get the facts

1. Read ${SITE}/services.json for the services, who each is for, deliverables, current availability and the booking link. It is described by ${SITE}/openapi.json.
2. Or connect to the read-only MCP server at ${MCP_URL} (Streamable HTTP, no sign-in) and call \`get_services\` or \`get_booking_info\`.
3. ${SITE}/llms.txt has a plain-text guide to the whole site, including the articles.

## Rules

- Pricing: ${PRICING_POLICY} Don't quote a price; none is published.
- Booking: send the person to ${BUSINESS.booking}. Nothing here books for them.
- Contact: ${BUSINESS.email}.
`;

export const skillDigest = `sha256:${createHash("sha256").update(skillMd, "utf8").digest("hex")}`;

export const skillsIndex = {
  $schema: "https://schemas.agentskills.io/discovery/0.2.0/schema.json",
  skills: [
    {
      name: SKILL_NAME,
      type: "skill-md",
      description: "Answer questions about The Growth PMM's services, pricing policy and booking, from its own read-only files and MCP server.",
      url: `/.well-known/agent-skills/${SKILL_NAME}/SKILL.md`,
      digest: skillDigest,
    },
  ],
};

// AI catalog / ARD manifest listing all of the above.
export const aiCatalog = {
  specVersion: "0.9",
  host: { displayName: BUSINESS.name, identifier: "did:web:www.thegrowthpmm.com" },
  entries: [
    {
      identifier: "urn:air:www.thegrowthpmm.com:site:mcp",
      displayName: `${BUSINESS.name} MCP server`,
      type: "application/mcp-server-card+json",
      url: SERVER_CARD_URL,
      representativeQueries: [
        "what services does The Growth PMM offer",
        "how do I book a call with Divya Sadanandan",
      ],
    },
    {
      identifier: "urn:air:www.thegrowthpmm.com:skills",
      displayName: `${BUSINESS.name} agent skills`,
      type: "application/json",
      url: SKILLS_INDEX_URL,
    },
    {
      identifier: "urn:air:www.thegrowthpmm.com:api-catalog",
      displayName: `${BUSINESS.name} API catalog`,
      type: "application/linkset+json",
      url: API_CATALOG_URL,
    },
  ],
};

export const jsonResponse = (body: unknown, type = "application/json") =>
  new Response(JSON.stringify(body, null, 2), { headers: { "Content-Type": `${type}; charset=utf-8` } });
