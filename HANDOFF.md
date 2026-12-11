# XLNC Prime website handoff

## Run locally

1. Install Node.js 20.19 or newer (Vite 8 requirement).
2. Copy `server/.env.example` to `server/.env` and set a unique admin email, password (16+ characters), random JWT secret (32+ characters), and Bunny Stream API key. The blank sample intentionally cannot start the server.
3. Run `npm run build` from the repository root, then `npm start`.
4. Open `http://localhost:5000`.

Never commit `server/.env`, `server/data/`, or uploaded customer files.

## Render configuration

- Build command: `npm run build`
- Start command: `npm start`
- Create a paid Render web service and a paid Render Postgres instance. Set `NODE_ENV=production`, `DATABASE_URL` (prefer the same-region internal database URL), `UPLOADS_DIR=/var/data/uploads`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `JWT_SECRET` in the service's private environment settings. The app refuses to start if production storage or any required secrets are missing or too weak.
- Attach a persistent disk to the web service, mounted at `/var/data`. Keep the service at one instance: Render disks attach to one instance, and this MVP keeps a small shared application-state cache in that server process. Photos and brochures use `/var/data/uploads`.
- Set `BUNNY_STREAM_LIBRARY_ID=838699` and `BUNNY_STREAM_API_KEY` in Render's private environment. The library ID is visible in the Bunny dashboard; get the API key from the `XLNC Prime Videos` library's API page. Never put the API key in the repository, browser code, or a message. Upload videos in Bunny Stream, then use the project's **Project Promotional Video** section in Admin to paste the Bunny Video ID. The public project page embeds the connected Bunny player.
- Set `OPENAI_API_KEY` in Render's private environment to enable the website chatbot. `OPENAI_MODEL` is optional and defaults to `gpt-6-luna`. Never put the API key in browser code or the repository. The chatbot reads current project details, gallery titles/captions, and construction updates from the database on each message; it does not save chat history. The endpoint has a per-IP request limit to protect API credits.
- The first boot seeds a single administrator from those variables. Every boot synchronizes that account to the configured email/password. Rotate the admin password and JWT secret together in the private variables and redeploy to invalidate outstanding sessions.
- The client owns `xlncprime.live`. Add it as a custom domain in Render, then copy the exact DNS records Render displays into the registrar's DNS panel and verify the domain there. Follow [Render's custom-domain instructions](https://render.com/docs/custom-domains); Render manages TLS and redirects HTTP to HTTPS. Remove conflicting `AAAA` records if present. Add the root domain first; Render can also associate/redirect the `www` version.

## Storage limitation and backup

In production the app stores its application state (projects, galleries, progress, admin hash, and enquiries) in a JSONB row in managed PostgreSQL. Uploaded brochures and images are saved under `UPLOADS_DIR` on the attached persistent disk. Promotional videos are stored, encoded, and streamed by Bunny Stream. Local development without `DATABASE_URL` uses `server/data/xlnc_db.json`.

The current app-state row is a deliberate small-site MVP bridge to Postgres, not a normalized, horizontally scalable data model. Run one web instance and keep the server update queue enabled. If lead volume or admin concurrency grows, move projects, enquiries, media metadata, and admins into separate relational tables before scaling beyond one instance. Check current [Render pricing](https://render.com/pricing) and Bunny Stream charges before choosing plans. The admin dashboard downloads a JSON backup of project and enquiry data; uploaded images and brochures need their own disk backup. Bunny-hosted video assets are managed in the Bunny account. Keep a separate export schedule and verify recovery periodically.

Before the first production deploy, export any records that must be kept from the current live site. This ZIP did not contain `server/data/` or Render's filesystem, so the app will seed a fresh state row when the new Postgres database is empty. If you have a JSON backup, the included importer can load it: set `DATABASE_URL`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`, then run `node server/scripts/import-state.js <backup.json>`. Media files must be copied separately into the persistent disk's `/var/data/uploads` directory; JSON export alone does not include them.

## Client confirmation required before launch

- Confirm XLNC Astro brochure figures, amenities, specifications, location highlights, and the corrected carpet-area figures against the approved brochure.
- Supply approved XLNC Astro project renders, interior/location media, brochure PDF, and promotional video.
- Confirm XLNC Chambers location, status, and all publishable details. Current placeholder material is clearly marked as demonstration content; replace it before public launch.
- Supply the official phone and WhatsApp numbers. Demo numbers have been removed from the public contact links.
- Confirm whether the seeded construction milestones reflect actual dated site updates. They remain marked as demonstration content and must not be presented as real progress.
- Supply any RERA registration details and approval language only if they are verified and approved for publication.
- Confirm the authorized administrator and who will maintain credentials and backups.

## Bunny Stream video setup

- Bunny account and video library `XLNC Prime Videos` (library ID `838699`) have been created. Confirm the account's billing details before the trial period ends.
- Set `BUNNY_STREAM_LIBRARY_ID=838699` and the library's API key as `BUNNY_STREAM_API_KEY` in the private Render environment. Redeploy after saving environment variables.
- Upload the video in the Bunny dashboard. In the admin portal, choose **Photos & Brochures**, select the project, and paste the Bunny Video ID into **Project Promotional Video**. The server checks the ID against the configured library before connecting it.
- Bunny may need time to encode the video before the embedded player works. The public project page shows the player after the ID is connected and encoding completes.
- The library uses Singapore replication. Replication cannot be removed after creation; usage charges depend on stored and delivered data. Check Bunny's current pricing in the account before production use.

## Current technical scope

React 18, Vite 8, Tailwind CSS 3, Express 4, JWT admin login, bcrypt password hashes, PostgreSQL JSONB state in production, persistent-disk image/PDF uploads, Bunny Stream video playback, and an OpenAI-powered site chatbot. The chatbot answers from live project, gallery caption, and construction update data. Admin can manage projects, project images, brochures, Bunny video IDs, progress posts, enquiry statuses, and download a JSON state backup. One admin account is supported; this is not multi-role access control. Project specifications and floor-plan datasets are seeded in code and are not fully editable in the admin UI. No email/CRM notification is configured.

Multiple administrator roles, scheduled backups, and automated lead notifications are outside the current implementation and require additional services and ongoing maintenance.
