# XLNC Prime website handoff

## Run locally

1. Install Node.js 20.19 or newer (Vite 8 requirement).
2. Copy `server/.env.example` to `server/.env` and set a unique admin email, password (16+ characters), and random JWT secret (32+ characters). The blank sample intentionally cannot start the server.
3. Run `npm run build` from the repository root, then `npm start`.
4. Open `http://localhost:5000`.

Never commit `server/.env`, `server/data/`, or uploaded customer files.

## Render configuration

- Build command: `npm run build`
- Start command: `npm start`
- Create a paid Render web service and a paid Render Postgres instance. Set `NODE_ENV=production`, `DATABASE_URL` (prefer the same-region internal database URL), `UPLOADS_DIR=/var/data/uploads`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `JWT_SECRET` in the service's private environment settings. The app refuses to start if production storage or any required secrets are missing or too weak.
- Attach a persistent disk to the web service, mounted at `/var/data`. Keep the service at one instance: Render disks attach to one instance, and this MVP keeps a small shared application-state cache in that server process.
- The first boot seeds a single administrator from those variables. Every boot synchronizes that account to the configured email/password. Rotate the admin password and JWT secret together in the private variables and redeploy to invalidate outstanding sessions.
- The client owns `xlncprime.live`. Add it as a custom domain in Render, then copy the exact DNS records Render displays into the registrar's DNS panel and verify the domain there. Follow [Render's custom-domain instructions](https://render.com/docs/custom-domains); Render manages TLS and redirects HTTP to HTTPS. Remove conflicting `AAAA` records if present. Add the root domain first; Render can also associate/redirect the `www` version.

## Storage limitation and backup

In production the app stores its application state (projects, galleries, progress, admin hash, and enquiries) in a JSONB row in managed PostgreSQL. Uploaded brochures, images and videos are saved under `UPLOADS_DIR` on the attached persistent disk. Local development without `DATABASE_URL` uses `server/data/xlnc_db.json`.

The current app-state row is a deliberate small-site MVP bridge to Postgres, not a normalized, horizontally scalable data model. Run one web instance and keep the server update queue enabled. If lead volume or admin concurrency grows, move projects, enquiries, media metadata, and admins into separate relational tables before scaling beyond one instance. Render currently lists its smallest paid web service at $7/month and smallest paid Postgres compute at $6/month; a 10 GB media disk at $0.25/GB is about $2.50/month, for an indicative base near $15.50/month before taxes, bandwidth over included usage, and domain renewal. Recheck [Render pricing](https://render.com/pricing) before purchase. Render documents daily persistent-disk snapshots retained for seven days; paid Postgres includes point-in-time recovery (window depends on workspace plan). The admin dashboard now downloads a JSON backup of project and enquiry data, but uploaded media needs its own disk backup. Keep a separate export schedule and verify recovery periodically.

Before the first production deploy, export any records that must be kept from the current live site. This ZIP did not contain `server/data/` or Render's filesystem, so the app will seed a fresh state row when the new Postgres database is empty. If you have a JSON backup, the included importer can load it: set `DATABASE_URL`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`, then run `node server/scripts/import-state.js <backup.json>`. Media files must be copied separately into the persistent disk's `/var/data/uploads` directory; JSON export alone does not include them.

## Client confirmation required before launch

- Confirm XLNC Astro brochure figures, amenities, specifications, location highlights, and the corrected carpet-area figures against the approved brochure.
- Supply approved XLNC Astro project renders, interior/location media, brochure PDF, and promotional video.
- Confirm XLNC Chambers location, status, and all publishable details. Current placeholder material is clearly marked as demonstration content; replace it before public launch.
- Supply the official phone and WhatsApp numbers. Demo numbers have been removed from the public contact links.
- Confirm whether the seeded construction milestones reflect actual dated site updates. They remain marked as demonstration content and must not be presented as real progress.
- Supply any RERA registration details and approval language only if they are verified and approved for publication.
- Confirm the authorized administrator and who will maintain credentials and backups.

## Current technical scope

React 18, Vite 8, Tailwind CSS 3, Express 4, JWT admin login, bcrypt password hashes, PostgreSQL JSONB state in production, local persistent-disk uploads. Admin can manage projects, project images, brochures, progress posts, enquiry statuses, and download a JSON state backup. One admin account is supported; this is not multi-role access control. Project specifications and floor-plan datasets are seeded in code and are not fully editable in the admin UI. No email/CRM notification is configured.

Large-video hosting, adaptive streaming, multiple administrator roles, reliable retention, scheduled backups, and automated lead notifications are outside the current low-cost implementation and require services and ongoing maintenance.
