# Hosting and care

## Budget

The local preview has no hosting subscription. No plan, API or domain has been purchased. Check current prices and get the owner's approval before starting a paid service.

| Item | Monthly planning amount |
| --- | --- |
| Vercel | Budget from US$20 for Pro for a commercial salon with one developer. Extra seats and usage can add charges. [Pricing](https://vercel.com/pricing) and [Hobby restrictions](https://vercel.com/legal/terms) |
| Supabase | Free for testing within limits. Pro starts at US$25 for the organization. Extra project compute, usage and add-ons may cost more. [Plans](https://supabase.com/pricing) |
| WhatsApp | Click-to-chat requires the customer to send a message. This site pays no WhatsApp API fees. Automated templates require a separate approved integration and may incur [Meta charges](https://business.whatsapp.com/products/platform-pricing). |
| Other | The Maps link and embedded place use no paid API key. No payment provider is connected. A custom domain costs extra at the registrar's yearly renewal price. Maintenance labour is separate. |

Allow roughly US$20 per month with Supabase Free or US$45 with both base paid plans, before taxes and extra usage. At an illustrative ₹90 per US dollar that is ₹1,800 or ₹4,050. Confirm the actual exchange rate and apply spending alerts. A free database may pause and needs independent backups.

## Preview setup for the developer

1. Connect the owner's Supabase and Vercel accounts. Use separate test and production data. Do not import a project straight into a publicly accessible production deployment. Prepare Vercel project protection and a preview branch first. Keep the production branch disconnected until the owner authorizes release.
2. In a fresh Supabase project run [the migration](../supabase/migrations/001_salon.sql) once in SQL Editor. This creates the settings, booking and rate-limit tables with row security, server functions and a private salon-images bucket. The server uses a service-role key. Keep it out of client code and screenshots. Never grant anonymous access to these tables.
3. Configure a Next.js project using the GitHub repository root, Node 24, npm ci and npm run build. In Preview environment settings add SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and a unique randomly generated ADMIN_PASSWORD of at least 24 characters. Use a password manager. Keep PUBLISHED=false. Leave SITE_URL unset to use the deployment hostname. Leave SALON_TEST unset. Check [the environment template](../.env.example). Never use NEXT_PUBLIC for secrets.
4. Create a protected preview deployment. Confirm authentication, database writes, image upload, time conflicts, status tracking and all links using test data only. Noindex prevents indexing requests but provides no access protection. Use Vercel deployment protection. Keep backup exports and all customer details out of the repository.
5. Check the logo, photos, telephone, map pin, weekly hours, holidays, reviews, services, prices and wedding terms with the owner. Obtain customer publication permission. Review the privacy and cancellation text, decide a retention period and arrange deletion of outdated customer records. The app has no automatic purge. Verify the WhatsApp destination with the owner before enabling it. Leave unconfirmed items blank or hidden.
6. Obtain final launch approval. Prepare the separate live project using the migration, approved settings and photos only. Use new production secrets. Apply SITE_URL with the final HTTPS origin and PUBLISHED=true only for production. Import approved settings through the dashboard. Verify both languages again before accepting bookings.
7. To use a domain the owner controls, add it in Vercel Project Settings → Domains and copy the exact DNS records Vercel shows to the registrar. Preserve mail records. Choose the primary domain, redirect the other hostname, wait for HTTPS and check the canonical URLs. See [domain setup](https://vercel.com/docs/domains/working-with-domains/add-a-domain).
8. If authorized, verify the property in Google Search Console using DNS or GOOGLE_SITE_VERIFICATION for an HTML tag. Submit /sitemap.xml. Set GA_ID only after analytics approval, privacy disclosures and any needed consent handling. The booking and dashboard pages exclude the analytics tag. Check robots.txt and the English and Tamil search previews. No search placement is guaranteed.

## Maintenance and recovery

- Daily, check requests, phone and calendar. Export required records privately. Weekly, recheck hours, photos, Instagram links and remaining storage. Review the hard-coded Maps rating and review extract in components/Site.tsx before release and monthly. Check dependency updates and spending. Advanced edits such as moving the map pin require a source update.
- On this computer stop the local server before copying the whole .local folder to encrypted storage. Include the SQLite database, password and photos. To recover, keep a copy of the damaged folder, restore the known-good folder and restart. Use a new password if the old one was exposed.
- For live service verify the provider backup schedule and keep a daily encrypted export of the database. Separately copy the private salon-images objects using their original file names. [Supabase backups](https://supabase.com/docs/guides/platform/backups) cover database records separately from stored image files. Keep copies in a restricted location away from the site. A bookings CSV alone cannot restore the site.
- Test recovery on a separate protected project before launch and quarterly. Pause new bookings during a recovery. Save current records. Restore a consistent database snapshot and corresponding images. Check settings, appointments, permissions and image access. Reconcile any requests received after the snapshot before changing the live connection. Rotate compromised keys, update the server environment and redeploy.
- For a broken code release, restore the prior known-good deployment, then check database compatibility and test a booking. Code rollback alone does not roll back data. The booking functions currently read the booking history together. Monitor latency and archive old records under the agreed retention policy before volume grows.
