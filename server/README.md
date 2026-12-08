# Free tools API (Cloudflare Pages Functions)

Two tools, served from the same Pages project and the same git push as the site:

| Page | Endpoint | Cost |
|---|---|---|
| `/tools/messaging-score/` | `POST /api/messaging-score` | none: rule-based, no model calls |
| `/tools/ai-visibility/` | `POST /api/visibility` | Anthropic API, capped at 20 runs a month |

Private, for Divya only: `/api/admin/usage?key=<ADMIN_TOKEN>` shows checks used and left this month, with a link to `/api/admin/leads?key=<ADMIN_TOKEN>` (CSV of everyone who ran a check). Visitors never see the count (Divya, 8 Dec 2026).

## Layout

- `functions/api/**` : one file per route. Pages turns these into endpoints. Each is three lines that call a handler.
- `server/handlers.js` : request handling, validation, limits, lead records.
- `server/lib/safe-fetch.js` : the only code that fetches a visitor-supplied URL.
- `server/lib/limits.js` : KV counters for the monthly cap, per-email and per-IP limits.
- `server/lib/email.js` : the work-email gate.
- `server/tools/` : the two tools' logic, pure enough to unit-test.
- `server/test/` : `npm run test:tools`.

`wrangler.jsonc` is **not** used. The site is a Pages project, configured in the Cloudflare dashboard.

## One-time setup on the Pages project

In Cloudflare: Workers & Pages > the Pages project > Settings.

1. **KV namespace.** Storage & Databases > KV > Create, name it `thegrowthpmm-tools`. Then in the Pages project, Settings > Bindings > Add > KV namespace: variable name **`TOOLS_KV`**, pick that namespace. Do it for Production and Preview.
2. **API key.** Settings > Variables and secrets > Add > type **Secret**, name **`ANTHROPIC_API_KEY`**. Encrypted, never in the repo. Without it the visibility check answers "isn't switched on yet" and the messaging score still works.
3. **Admin token.** Same place, Secret, name **`ADMIN_TOKEN`**, any long random string. Without it the lead export is off.
4. **Spend limit (the real money stop).** In the Anthropic Console, set a monthly spend limit on the workspace the key belongs to, around US$10. The KV counter keeps runs to 20 a month, but KV has no atomic increment, so a burst of simultaneous runs can overshoot by one or two. The Console limit cannot be overshot.
5. Redeploy (Deployments > Retry, or push any commit). Bindings only apply to new deployments.

Optional plain variables, with their defaults: `VISIBILITY_MONTHLY_CAP` 20, `VISIBILITY_PER_EMAIL` 1, `VISIBILITY_PER_IP` 2, `MESSAGING_PER_IP_HOUR` 20, `VISIBILITY_MODEL` `claude-opus-5-5`.

## Limits

- **Monthly cap:** 20 visibility runs per calendar month (UTC), shared by everyone. Only the private usage page shows the count; at zero, visitors see "paused for the rest of this month".
- **Per email:** 1 run a month. **Per IP:** 2 runs a month. Both are stored as SHA-256 hashes, not raw addresses.
- A run is counted *before* the model is called, and given back if the call fails, so a failed run never costs the visitor their check.
- **Messaging score:** 20 checks per IP per hour, because each one fetches a third-party page.

## Work-email gate

Well-formed address, not on the free/disposable provider list in `server/lib/email.js`, and the domain must publish MX records. It doesn't prove the visitor owns the inbox. The limits are what protect the budget.

## URL fetching (messaging score)

`safeFetchHtml` refuses non-http(s), non-standard ports, credentials in the URL, `localhost` / `.internal` / `.local` and single-label names, and any IP literal or DNS answer (A and AAAA) in private, loopback, link-local, CGNAT, multicast or reserved space, including IPv4 hidden in IPv6. Redirects are followed by hand (max 4) and every hop is checked again. One 8-second deadline covers the whole thing, and the body is cut at 1 MB.

## Local testing

```
npm run build                      # needs PUBLIC_AUDIT_ENDPOINT set, as before
npx wrangler pages dev dist --kv TOOLS_KV --binding ANTHROPIC_API_KEY=sk-...
```

## Emailing AI visibility results (added 2026-12-08)
When a check finishes, the server posts the results to the Growth Audit Apps Script (`PUBLIC_AUDIT_ENDPOINT`, already set on the Pages project) with `type: "visibility"`, and the script emails them to the visitor plus a copy to Divya. Rows go to a "Visibility" tab in the audit sheet.
- Off until the Pages project has the secret `VISIBILITY_EMAIL_SECRET`, matching the script property `VIS_SECRET`. The secret stops strangers using the public script URL to send mail, and the gate stops an older script (no visibility branch) from emailing a blank 0/50 audit.
- `GET /api/visibility` returns `{emailResults}`; the page only promises an email when it is true.
- The run and the email sit in `waitUntil`, so a dropped connection doesn't lose the email straight away. Cloudflare only allows about 30 seconds after a disconnect, so the page says "switch tabs", never "close the tab".
- The leads CSV has an `emailed` column: `sent`, `off`, or `NOT SENT: reason`.

## Shareable reports (added 2026-12-08)
Each finished check is saved in KV as `report:<32-hex id>` for 180 days (no email address in it). The page shows **Download PDF** (the browser's Save as PDF, with a print stylesheet that keeps only the report) and **Copy share link** (`/tools/ai-visibility/report/?id=...`, noindex). `GET /api/visibility/report?id=` serves it. The results email links to it. GA4: `tool_report_download`, `tool_report_share`, `tool_report_view`.
