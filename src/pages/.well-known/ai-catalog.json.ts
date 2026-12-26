import type { APIRoute } from "astro";
import { aiCatalog, jsonResponse } from "../../lib/agent-discovery";

export const GET: APIRoute = () => jsonResponse(aiCatalog);
