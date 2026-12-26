import type { APIRoute } from "astro";
import { jsonResponse, serverCard } from "../../lib/agent-discovery";

// MCP Server Card (SEP-2127) at <endpoint>/server-card. The older cards under
// /.well-known/mcp* stay for clients that still look there.
export const GET: APIRoute = () => jsonResponse(serverCard, "application/mcp-server-card+json");
