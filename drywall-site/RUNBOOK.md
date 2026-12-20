# RUNBOOK — [COMPANY NAME] Drywall site + ops app

One page. Keep it next to the Railway login.

## How it runs

- **One Railway service** builds `drywall-site/Dockerfile` (Next.js standalone, Node 22). Set the service **Root Directory** to `drywall-site`.
- **On every start**, `docker-entrypoint.sh` runs `prisma migrate deploy`, then starts `node server.js` as the non-root `nextjs` user. A failed migration stops the deploy, and the previous version keeps serving.
- **Health:** `GET /api/health` runs `SELECT 1` against the database. It returns `200 {"status":"ok","db":"connected"}`, or `503` when the database is down. `railway.json` uses it as the healthcheck and restarts the service `ON_FAILURE` (up to 5 times).
- **Postgres:** the Railway Postgres plugin. Set `DATABASE_URL=${{Postgres.DATABASE_URL}}`.
- **Uploads:** a Railway **Volume mounted at `/data`**, with `UPLOAD_DIR=/data/uploads`. Without a volume, uploaded photos and plans are lost on every deploy.
  - Accepted types: JPEG, PNG, WebP, and PDF, checked by file content (magic bytes), not by extension.
  - Files are stored under random names and served only through `/api/admin/files/[id]`, which requires a login.
- **Admin:** go to `/admin` and pick a role. OWNER uses `ADMIN_PASSWORD`. OFFICE and CREW are optional and only work when their passwords are set. Sessions last 12 hours.
- **Rate limits** on public forms are kept in memory per instance. Run **one replica**. If you scale out, move the limiter to Redis first.

### First deploy

1. Create a Railway project, add **Postgres**, and add a service from this repo with Root Directory `drywall-site`.
2. Add a Volume to the service, mounted at `/data`.
3. Set the variables from `.env.example`. At minimum set `DATABASE_URL`, `ADMIN_PASSWORD`, `SESSION_SECRET`, `UPLOAD_DIR`, and `NEXT_PUBLIC_SITE_URL`.
4. Deploy. Migrations run automatically.
5. Open `/admin` → **Price Sheet** and replace every starter rate with Don's real numbers. The starter rows seed themselves on first visit, or you can run `npm run prisma:seed`.
6. Fill in the `[PLACEHOLDER]` values in `src/config/company.ts`:
   - name, phone (`display` and `e164`), address, email, hours, and Dad's and Uncle's names
   - replace `public/docs/coi-placeholder.pdf` with the real certificate of insurance
   - put photos in `public/gallery/`
   - Until `phone.e164` is set, every "Call" button goes to `/quote`. The admin dashboard's launch checklist lists whatever is still unfilled.

## Backups and restore

- **Automatic:** turn on Railway Postgres backups (service → *Backups*) with a daily schedule. To restore, pick a backup → *Restore*, then redeploy the app service.
- **Manual snapshot** before risky changes, from a machine that has `pg_dump`:
  ```bash
  pg_dump "$DATABASE_URL" --format=custom --no-owner --file=drywall-$(date +%F).dump
  ```
- **Restore into a fresh database:**
  ```bash
  pg_restore --clean --if-exists --no-owner --dbname="$NEW_DATABASE_URL" drywall-YYYY-MM-DD.dump
  ```
  Then point `DATABASE_URL` at the new database and redeploy. Migrations that are already applied are skipped.
- **Uploads live on the volume, not in Postgres.** Back them up with Railway volume backups. You can also copy `/data/uploads` off the box using `railway ssh` and tar.
- **Job costs for the accountant:** in the admin sidebar, choose **Export jobs (CSV)** (QuickBooks-friendly, OWNER/OFFICE).

## Rotating secrets

After any change, redeploy and then check that `/api/health` returns 200.

| Secret | How | Effect |
|---|---|---|
| `ADMIN_PASSWORD` / `OFFICE_PASSWORD` / `CREW_PASSWORD` | Set a new value (12+ chars). | The new password works right away. Existing sessions stay valid until they expire. To end them now, also rotate `SESSION_SECRET`. |
| `SESSION_SECRET` | `openssl rand -base64 48` → paste. | Everyone is signed out immediately. |
| Postgres password | Railway Postgres → *Regenerate credentials*. | `${{Postgres.DATABASE_URL}}` updates automatically. Redeploy the app. |
| `STRIPE_SECRET_KEY` | Roll the key in the Stripe dashboard, paste the new key, then expire the old one. | Deposit links already sent keep working. |
| Twilio / OpenPhone / webhook secret | Create a new key at the provider, paste it, then revoke the old one. | Text messages resume on the next send. |

**If a secret leaks:**
1. Rotate it.
2. Rotate `SESSION_SECRET`.
3. Look for unknown status changes on the Lead Board.
4. Check the Railway deploy and audit logs.

## Concept preview on GitHub Pages (no server)

`sh scripts/build-preview.sh /Sergio` (match the repo name's case) builds the public pages as static files into `preview-out/`
(no API, admin or database; forms check required fields and show the confirmation page without
sending anything; the preview is marked noindex). Publish by committing the contents of
`preview-out/` to the root of the `gh-pages` branch. Repo Settings → Pages → Source: "Deploy from a
branch", `gh-pages` / `(root)`. URL: `https://<owner>.github.io/<repo>/`.

Concept board (the ten-panel mockup layout built from live screenshots): serve `preview-out/`
at its base path (e.g. `cd <dir containing a Sergio -> preview-out link> && python3 -m http.server 3300`),
then `node scripts/build-showcase.cjs http://127.0.0.1:3300/Sergio`. It writes `preview-out/showcase/`.
