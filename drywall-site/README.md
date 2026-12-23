# The Drywall Guys — public site + operations app

A mobile-first marketing site for a family-run Tulsa drywall company, with an internal operations app at `/admin`. The admin app includes:

- a lead board
- a price-sheet quote builder
- job costing with gross profit per labor hour
- Google review texts
- weekly KPIs

**Stack:** Next.js 15 (App Router, standalone), strict TypeScript, Tailwind v4, Three.js / React Three Fiber and hand-written WebGL2, GSAP + Lenis, Prisma + PostgreSQL, Zod.

## Local development

```bash
cd drywall-site
npm install
cp .env.example .env          # fill in DATABASE_URL, ADMIN_PASSWORD, SESSION_SECRET, UPLOAD_DIR
npx prisma migrate deploy
npm run prisma:seed            # starter price sheet (review every rate before quoting)
npm run dev                    # http://localhost:3000  ·  admin: /admin
```

## Checks

```bash
npx prisma validate
npm run typecheck
npm run lint
npm test
npm run build
```

## Where things live

| What | Where |
|---|---|
| Business identity: name, phone, address, team, services, service area, finish levels, sample reviews | `src/config/company.ts` (the only place to edit) |
| Database schema and migrations | `prisma/` |
| Public pages | `src/app/(site)/` |
| Admin pages | `src/app/admin/` |
| API routes, each Zod-validated | `src/app/api/` |
| Quote math (tested) | `src/lib/pricing.ts` |
| Upload rules (magic-byte checked, private) | `src/lib/storage.ts` |
| 3D wall on the home page | `src/components/three/` |
| Live mud wall, finish levels, framing and night map | `src/components/{mud,levels,frame,map}/` |
| How every render and 3D model is made | `pipeline/README.md` |

## Before launch

Every `[PLACEHOLDER]` is listed on the admin dashboard's launch checklist. Replace them in `src/config/company.ts`:

- the phone (`e164` turns on the click-to-call buttons)
- the email, address and hours
- Dad's and Uncle's names

Then:

- Replace `public/docs/coi-placeholder.pdf` with the real certificate of insurance.
- Swap each sample review for a real Google review.
- Set the real rates in **Admin → Price Sheet**.

Deploying, backups and secret rotation are covered in [`RUNBOOK.md`](./RUNBOOK.md).
