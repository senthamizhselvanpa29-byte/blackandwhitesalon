# Local test report

Tested on 29 December 2026 on Windows using a Next.js production build, Chrome and an isolated local database. No appointments were sent to the salon.

| Check | Outcome |
| --- | --- |
| TypeScript, production build and five automated scheduling tests | Passed. Includes unknown prices, discount expiry, hold expiry, overlapping staff and chair use, holidays and blocked time. |
| Mobile routing | 30 active English and Tamil pages passed at 390 px. Each had a single main heading and no horizontal overflow. Six hidden or invalid paths returned 404. Four conditional service URLs worked when test services were enabled. |
| Layout and media | Checked English and Tamil homepage widths from 320 to 1440 px. Inspected the desktop and mobile previews. Google Maps and five Instagram embed frames loaded in Chrome. Tested gallery zoom. Reels open externally. |
| Customer flow | Sent an enquiry with no fabricated time or price, checked private access, rejected a wrong token, cancelled and tested the mobile form. |
| Owner flow | Tested login, access rejection, stale edits, services, combined price and duration, photo upload and removal, holiday closure, approval, rescheduling, cancellation and logout. |
| Double booking | Two concurrent requests for one available chair at the same time produced one hold and one conflict. |
| Database migration | Ran SQL in an isolated PostgreSQL-compatible PGlite instance with simulated Supabase roles and a bucket table. Anonymous reads failed as intended. Server reads, writes, version checks and rate counters passed. Live Supabase and its storage API still need testing. |

## Lighthouse

One local mobile run of the English homepage scored 94 performance, 100 accessibility, 96 best practices and 69 SEO. Largest contentful paint was about 3 seconds. The preview deliberately disables search crawling, which caused the SEO deduction. Chrome reported a blocked script evaluation under the content security policy. The policy was kept in place. These numbers describe a local test and do not predict a customer's network speed.

## Repeating the checks

Run npm run check, npm test and npm run build. For browser tests use an isolated checkout with no cloud variables or password override. Install Chrome. In PowerShell run `$env:SALON_TEST='1'` and then `npm start -- -p 3210`. Run `node tests/preview.mjs` in another window. Stop the test server and clear the test setting before normal use. Test data goes into .tools/test-db. The script changes settings, so never point it at a real database.

## Still to verify online

Check Android and iPhone hardware, in-app Instagram and WhatsApp browsers, keyboard and screen reader navigation, public DNS, HTTPS, real host performance, live database permissions and backups. Confirm the authorized WhatsApp destination, costs, customer image permissions and booking rules. Test the protected preview with two devices. After launch approval, check indexing, structured data, redirects, analytics if enabled and the final Lighthouse scores. No automated WhatsApp, payment or public launch was tested.
