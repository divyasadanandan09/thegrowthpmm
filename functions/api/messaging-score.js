// POST /api/messaging-score. Logic lives in server/handlers.js.
import { messagingScore } from "../../server/handlers.js";
export const onRequestPost = messagingScore;
