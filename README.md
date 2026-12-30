# Raja Black & White Salon & Spa

A bilingual salon website for Velippalayam, Nagapattinam. English starts at / and Tamil starts at /ta. The owner dashboard is in English and edits content in both languages.

## Open the website on the salon computer

On the prepared Windows computer, double-click **Start Salon.cmd**. Leave its window open. Open [English](http://127.0.0.1:3210/), [தமிழ்](http://127.0.0.1:3210/ta), [gallery](http://127.0.0.1:3210/gallery) or [owner dashboard](http://127.0.0.1:3210/admin) on that computer. Press Ctrl+C in the server window to stop it.

On the first visit to the local dashboard the app creates a private password file in `.local/admin-password.txt`. Keep that file private. Anyone with access to your computer account could read the local files. The online version uses a separate password. Local changes and appointments stay on this computer.

- [Owner guide and booking rules](docs/OWNER.md)
- [Deployment, running costs, backups and recovery](docs/OPERATIONS.md)
- [Testing report and launch checks](docs/TESTING.md)

## What is ready

There are 15 active customer pages per language. Hair colouring and skin care each have a separate page that appears when the owner enables a verified service in that category. Pricing, staff, time slots, WhatsApp, offers, photo comparisons and wedding packages depend on the available business information.

The site uses the [salon Instagram](https://www.instagram.com/rajablackandwhite_salon/) emblem and the business's interior and entrance photos from [Google Maps](https://www.google.com/maps?cid=17840528123972273185). The call number also appears in the [groom makeup Reel](https://www.instagram.com/rajablackandwhite_salon/reel/DHlITFmirmt/). The Google listing showed 4.9 stars from 534 reviews on 29 December 2026. This is a dated snapshot and should be rechecked before launch.

The demo uses 61 WebP photographs and stills and four silent MP4 clips from the salon. These files are public in `public/portfolio` and indexed in `lib/demo-files.json`. Keep private originals out of this directory. The salon and creators retain rights to their media.

## Vercel owner demo

Open **Admin → WhatsApp** for message previews and setup. See the [owner instructions](docs/OWNER.md) for the difference between manual sharing and automatic messages.

The salon project uses a production-only private Vercel Blob store in Mumbai. Vercel provides the store ID and short-lived credentials. A high-entropy owner password stays offline. Only its SHA-256 verifier is configured as the production secret `SALON_ADMIN_SHA256`. To rotate it, generate a new 32-byte random password, replace the verifier with the hex digest of the exact password text and redeploy. Existing sessions will no longer work on the new deployment.

Customers select services and a date at `/booking`. Sign in at `/admin`, open Appointments, and choose a request. Enter its length in minutes and select an available time in India. Confirm the appointment. The customer's private tracking link reflects the change. Contact the customer directly if they need a phone notification. Until a schedule and team are set up, the owner can confirm one visit at a time. Ordinary previews without storage stay read-only. The Supabase instructions in the operations guide are an alternative setup.

## Development

Use Node.js 24 or newer and npm. From the repository root, run `npm ci`, then `npm run dev` and open http://127.0.0.1:3000. For a local production build use `npm run build` then `npm start`. The Windows shortcut runs the last build on port 3210. Rebuild after changing source files.

Next.js App Router handles localized routes, metadata and the booking API. React, local fonts, CSS and SVG provide the interface and motion. The database adapter uses SQLite for local work and Supabase on Vercel. Photos are compressed with Sharp. The owner uses password authentication and a signed eight-hour session. There is no public customer account system.

Keep real appointments off the development server. Do not add local databases, passwords, customer exports or environment files to GitHub.
