import type { APIRoute } from "astro";
import { jsonResponse, skillsIndex } from "../../../lib/agent-discovery";

// Agent skills discovery index (v0.2.0). The digest is computed from the same
// string the SKILL.md endpoint serves, so the two can't drift apart.
export const GET: APIRoute = () => jsonResponse(skillsIndex);
