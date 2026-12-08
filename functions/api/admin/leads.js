// GET /api/admin/leads (Bearer ADMIN_TOKEN). Logic lives in server/handlers.js.
import { leads } from "../../../server/handlers.js";
export const onRequestGet = leads;
