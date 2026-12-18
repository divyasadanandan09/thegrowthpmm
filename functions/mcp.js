// POST /mcp: read-only MCP server for buyers' agents. Logic lives in server/mcp.js.
import { mcpPost, mcpGet, mcpOptions } from "../server/mcp.js";
export const onRequestPost = mcpPost;
export const onRequestGet = mcpGet;
export const onRequestOptions = mcpOptions;
