import type { APIRoute } from "astro";
import { getPosts } from "../lib/posts";
import { BUSINESS, PRICING_POLICY, SITE, services, currentAvailability } from "../lib/agent-info";

// /llms.txt (llmstxt.org): a plain guide to the site for AI assistants. Service
// pages and posts come from the collection, so a new post shows up here too.
export const GET: APIRoute = async () => {
  const posts = await getPosts();
  const pages = posts.filter((p) => p.data.type === "page");
  const articles = posts.filter((p) => p.data.type !== "page");
  const avail = currentAvailability();
  const link = (p: (typeof posts)[number]) => `- [${p.data.headline ?? p.data.title.replace(/\.$/, "")}](${SITE}/${p.id}/): ${p.data.excerpt}`;

  const body = `# ${BUSINESS.name}

> ${BUSINESS.summary}

Run by ${BUSINESS.owner}. ${BUSINESS.background} ${BUSINESS.location}

## Who it's for

${BUSINESS.audience}

## Services

${services
  .map((s) => `### ${s.name} (${s.duration})\n\n${s.forWho}\n\n${s.deliverables.map((d) => `- ${d}`).join("\n")}\n\nMore: ${s.page}`)
  .join("\n\n")}

## Pricing

${PRICING_POLICY}
${avail ? `\n## Availability\n\n${avail.summary}.\n` : ""}
## Book a call

- [Book a free 20-minute consultation](${BUSINESS.booking}): ${BUSINESS.bookingNote}
- Email: ${BUSINESS.email}
- Machine-readable summary: ${SITE}/services.json (described at ${SITE}/.well-known/openapi.json)
- MCP server for agents (read-only, no sign-in): ${SITE}/mcp (card at ${SITE}/.well-known/mcp.json)

## Service pages

${pages.map(link).join("\n")}
- [FAQ](${SITE}/faq/): straight answers on scope, process and pricing
- [Free Growth Audit](${SITE}/growth-audit/): a short quiz that returns a written read of where growth is breaking

## Articles

${articles.map(link).join("\n")}

## Optional

- [Teardowns](${SITE}/teardowns/): homepage message teardowns
- [Messaging score](${SITE}/tools/messaging-score/): a free tool that scores a homepage's message
- [AI visibility check](${SITE}/tools/ai-visibility/): a free tool that checks whether AI assistants recommend a business
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
