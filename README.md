# Tesla Invest — Multi-Currency Curated Funds Platform

A full-stack fintech monorepo for **Tesla Invest**, combining a curated multi-currency digital investment platform with an immutable PostgreSQL double-entry accounting core, tiered KYC compliance workflows, and investor/admin operational portals.

> **Portfolio Demonstration Notice:** All curated funds, yields, balances, and sandbox payment flows are implemented strictly for technical demonstration and do not constitute investment advice or regulated securities custody.

---

## Architecture Overview

| Workspace | Stack | Purpose |
| --- | --- | --- |
| `apps/web` | Next.js 16 (App Router / Turbopack), React 19, Tailwind CSS 4, React Query, Recharts | Marketing showcase, Curated Funds catalog, Yield/DCA Simulator, Investor Portal, and Admin Portal |
| `apps/api` | NestJS 10, Prisma 7 (`@prisma/adapter-pg`), PostgreSQL 16, Zod, Swagger, `pdf-lib` | Double-entry ledger engine, Auth + TOTP 2FA, Multi-currency Wallets & FX, KYC (`@vercel/blob` / local), Investments, Maker-Checker Withdrawals, and SSE Notifications |
| `packages/config` | TypeScript | Brand constants (`BRAND_CONFIG`) and multi-currency formatting (`USD`, `EUR`, `GBP`, `NGN` minor-unit arithmetic) |
| `packages/types` | TypeScript | Shared financial, investment, KYC, user, and API response contracts |
| `packages/validation` | TypeScript | Shared validation constants and field constraints |
| `infrastructure` | Docker Compose | Local PostgreSQL 16, Redis 7, MinIO, and Mailpit services |

---

## Core Capabilities

- **Immutable Double-Entry Ledger Core:**
  - All monetary values stored in integer minor units (`BigInt`).
  - `SERIALIZABLE` PostgreSQL transactions with deferred SQL constraint triggers enforcing `SUM(DEBIT) = SUM(CREDIT)` and immutability on posted entries (`apps/api/prisma/ledger-invariants.sql`).
- **Multi-Currency Wallets & Atomic FX Swaps:**
  - Isolated investor ledger accounts per currency (`USD`, `EUR`, `GBP`, `NGN`) with admin-configured FX pairs and basis-point spreads.
- **Curated Funds Lifecycle:**
  - Fixed-income, money-market, clean-energy, and AI innovation funds with Offering Memorandum version capture, optional Maturity Auto-Reinvest, Recurring DCA schedules, and early redemption penalties.
- **Security, KYC & Compliance Controls:**
  - JWT with JTI rotation + refresh token reuse detection, AES-256-GCM encrypted TOTP 2FA secrets, email verification & password resets.
  - Private KYC file uploads validated by magic bytes behind 15-minute HMAC-signed expiring URLs.
  - Tiered daily withdrawal limits (Tier 1: `$5,000/day`, Tier 2: `$250,000/day`), automatic 24-hour withdrawal holds after password/2FA changes, and dual-admin maker-checker approvals for withdrawals `>= $50,000` USD equivalent.
- **Reporting & Emergency Controls:**
  - `pdf-lib` account statements, CSV ledger exports, SSE real-time notifications, audit log trail, and emergency circuit breakers (`MAINTENANCE_MODE`, `PAUSE_DEPOSITS`, `PAUSE_WITHDRAWALS`).

---

## Quick Start

### 1. Environment Configuration
Copy the example environment file and configure local secrets:

```bash
cp .env.example .env
```

If running PostgreSQL/Redis/MinIO via Docker:

```bash
docker compose -f infrastructure/docker-compose.yml up -d
```

### 2. Install Dependencies

```bash
npm --prefix apps/api install
npm --prefix apps/web install
```

### 3. Database Setup & Seed

```bash
npm --prefix apps/api run prisma:generate
npm --prefix apps/api run prisma:push
npm --prefix apps/api run prisma:seed
```

To install PostgreSQL ledger balance triggers directly, apply `apps/api/prisma/ledger-invariants.sql` against your database.

### 4. Run Development Servers

```bash
# Terminal 1 — NestJS API (http://localhost:4000/api/v1 & Swagger at /api/docs)
npm --prefix apps/api run dev

# Terminal 2 — Next.js Web App (http://localhost:3000)
npm --prefix apps/web run dev
```

### Seeded Development Accounts (After Running Seed)

| Role | Email | Password |
| --- | --- | --- |
| Super Admin | `admin@teslainvest.local` | `Admin@123456!` |
| Verified Investor | `investor@teslainvest.local` | `Investor@123!` |

---

## Verification Scripts

```bash
# API
npm --prefix apps/api run type-check
npm --prefix apps/api run lint
npm --prefix apps/api run test
npm --prefix apps/api run build

# Web
npm --prefix apps/web run type-check
npm --prefix apps/web run lint
npm --prefix apps/web run build
```

---

## Production Deployment (Vercel Full-Stack + Supabase PostgreSQL)

This monorepo is configured for zero-Docker production deployment of both `apps/web` and `apps/api` on Vercel with hosted Supabase PostgreSQL, Vercel Private Blob storage, and Vercel Schedules:

1. **Database (Supabase):** Configured for hosted TLS and serverless pooling via `apps/api/src/database/pg-pool.config.ts` (automatically upgrading runtime `VERCEL` connections on `pooler.supabase.com:5432` to Supavisor Transaction Mode `:6543` with bounded connections). Ensure `schema.prisma`, `apps/api/prisma/ledger-invariants.sql`, and `apps/api/prisma/seed.ts` have been applied to your Supabase project.
2. **Backend (`apps/api` on Vercel):**
   - Root Directory: `apps/api`, Framework: `NestJS`, Build Command: `npx prisma generate && npm run build`, Install Command: `npm ci --include=dev`.
   - Connect a private Vercel Blob Store (`BLOB_READ_WRITE_TOKEN`) and set `STORAGE_PROVIDER=vercel_blob` for persistent private KYC document storage across serverless cold starts.
   - Set `CRON_SECRET` (`>= 16` chars); `apps/api/vercel.json` registers hourly (`/api/v1/internal/schedules/hourly`) and daily (`/api/v1/internal/schedules/daily`) Vercel Schedules secured via constant-time `Authorization: Bearer $CRON_SECRET` checks.
   - Required env vars on `apps/api`: `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`, `COOKIE_SECRET`, `ENCRYPTION_KEY`, `CRON_SECRET`, `STORAGE_PROVIDER=vercel_blob`, `BLOB_READ_WRITE_TOKEN`, `APP_URL`, `FRONTEND_URL`, `ALLOWED_ORIGINS`, `PLATFORM_CURRENCY=USD`.
3. **Frontend (`apps/web` on Vercel):**
   - Import `https://github.com/samuel-busayo/tesla` into Vercel and set **Root Directory** to `apps/web` (leave **Include source files outside of the Root Directory** enabled so `@investcore/*` packages resolve cleanly).
   - Build Command: `npm run build`, Install Command: `npm ci --include=dev`.
   - Required env vars in Vercel:
     - `API_UPSTREAM_URL` = your live API origin — enables the built-in same-origin `/api/v1/*` proxy in `apps/web/next.config.ts` so `HttpOnly` refresh cookies work without cross-origin restrictions.
     - `NEXT_PUBLIC_API_URL` = `/api/v1`
     - `NEXT_PUBLIC_APP_URL` = your live Vercel Web URL

*(Optional alternative: `render.yaml` is also included for native Node.js deployment of `apps/api` with in-process `@Cron` schedules enabled automatically outside `VERCEL`.)*


