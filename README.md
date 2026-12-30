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

With no Supabase settings and `PUBLISHED` unset or false, Vercel renders a read-only preview in both languages. Visitors can explore 20 services, choose a preferred date and call the salon. The preview collects no booking details, disables administration and requests that search engines skip indexing. For live appointments, configure the database and owner credentials using the operations guide. Review public assets and service availability with the owner before launch.

## Development

Use Node.js 24 or newer and npm. From the repository root, run `npm ci`, then `npm run dev` and open http://127.0.0.1:3000. For a local production build use `npm run build` then `npm start`. The Windows shortcut runs the last build on port 3210. Rebuild after changing source files.

Next.js App Router handles localized routes, metadata and the booking API. React, local fonts, CSS and SVG provide the interface and motion. The database adapter uses SQLite for local work and Supabase on Vercel. Photos are compressed with Sharp. The owner uses password authentication and a signed eight-hour session. There is no public customer account system.

Keep real appointments off the development server. Do not add local databases, passwords, customer exports or environment files to GitHub.
