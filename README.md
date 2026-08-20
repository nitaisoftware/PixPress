> ⚠️ **First step after unzip:** rename the folder `app/api/auth/-...nextauth-` to `app/api/auth/[...nextauth]` (the square brackets are required by Next.js; they were stripped during packaging).

# PixPress — Full-Stack Starter (Next.js + Prisma + Auth + Stripe)

A runnable backend scaffold for PixPress. Image processing stays **client-side** (Canvas) — the server handles accounts, saved history, plans, billing, and the REST API.

## Prerequisites
- Node 18+
- A Postgres database (Supabase or Neon — both have free tiers)
- A Stripe account (test mode is fine)

## Setup
1. `npm install`
2. Copy `.env.example` to `.env` and fill in the values.
3. `npx prisma migrate dev --name init`  (creates the tables)
4. `npm run dev`  → http://localhost:3000

## Environment (.env)
| Key | What |
|---|---|
| DATABASE_URL | Postgres connection string |
| AUTH_SECRET | `openssl rand -base64 32` |
| AUTH_GOOGLE_ID / AUTH_GOOGLE_SECRET | Google OAuth (optional) |
| STRIPE_SECRET_KEY | Stripe secret |
| STRIPE_WEBHOOK_SECRET | From `stripe listen` |
| STRIPE_PRICE_PRO | Price ID for the $9/mo Pro plan |
| NEXT_PUBLIC_BASE_URL | http://localhost:3000 in dev |

## What's wired
- **Auth** — Auth.js (email + Google). See `lib/auth.ts`.
- **DB** — Prisma schema for User, Batch, ApiKey, Subscription (`prisma/schema.prisma`).
- **Optimizer** — the real client-side Canvas pipeline (`components/Optimizer.tsx`), lifted from the working prototype. Records each batch to `/api/batches`.
- **History/Analytics** — `GET/POST /api/batches`.
- **API keys** — `GET/POST/DELETE /api/keys` (stores only a hash; shows the token once).
- **Billing** — `POST /api/billing/checkout`, `POST /api/billing/portal`, `POST /api/stripe/webhook` (sets plan on subscription events).
- **Plan gating** — `lib/plan.ts` enforces batch limits server-side.
- **REST API** — `POST /api/v1/batch-process` (server-side Sharp) + `GET /api/v1/usage`, authed by Bearer API key.

## Port the UI
Recreate the screens from the design files (`../PixPress Prototype.dc.html`) as React components using your styling. The design tokens are in `app/globals.css`. Start with `components/Optimizer.tsx` (already done) and build out the shell around it.

## Deploy
Vercel (recommended): push to GitHub, import, set the env vars, add the Stripe webhook endpoint `/api/stripe/webhook`. Any Node host works too.
