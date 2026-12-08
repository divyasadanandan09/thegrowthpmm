// POST /api/visibility runs a check; GET says whether results are emailed too.
// Logic lives in server/handlers.js.
import { visibility, visibilityConfig } from "../../server/handlers.js";
export const onRequestPost = visibility;
export const onRequestGet = visibilityConfig;
