// GET /api/admin/usage?key=ADMIN_TOKEN. Logic lives in server/handlers.js.
import { usage } from "../../../server/handlers.js";
export const onRequestGet = usage;
