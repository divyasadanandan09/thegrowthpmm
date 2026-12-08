// GET /api/visibility/report?id=... Logic lives in server/handlers.js.
import { report } from "../../../server/handlers.js";
export const onRequestGet = report;
