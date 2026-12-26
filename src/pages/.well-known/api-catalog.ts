import type { APIRoute } from "astro";
import { apiCatalog, jsonResponse } from "../../lib/agent-discovery";

// RFC 9727 API catalog. Content-Type is also set in public/_headers, because the
// built file has no extension and Cloudflare would guess it.
export const GET: APIRoute = () => jsonResponse(apiCatalog, "application/linkset+json");
