# INVESTCORE — Digital Investment Platform

> **Status:** Active Development | **Phase:** 0 — Foundation
> **Version:** 0.1.0 | **Last Updated:** 2026-08-10

---

## 1. Product Summary

**INVESTCORE** is a production-grade digital investment platform that allows retail investors to:
- Create accounts and complete KYC verification
- Browse and invest in curated investment products
- Track portfolio performance and investment returns
- Manage deposits, withdrawals, and transaction history
- Receive notifications and manage account security

Administrators can manage users, investment products, financial operations, compliance workflows, and platform settings through a dedicated admin interface.

---

## 2. Brand Identity

| Token | Value |
|---|---|
| Brand Name | INVESTCORE |
| Primary Color | `#E11D3F` (Crimson) |
| Background | `#0A0A0B` (Near-black) |
| Surface | `#141416` / `#1C1C1F` |
| Text Primary | `#FFFFFF` |
| Text Secondary | `#9CA3AF` |
| Accent | `#E11D3F` |

> All brand tokens are centralized in `packages/config/src/brand.ts` and `apps/web/src/styles/tokens.css`.
> Replace `INVESTCORE` with the final brand name by updating the config file only.

---

## 3. Technology Stack

### Frontend
| Technology | Purpose |
|---|---|
| Next.js 15 (App Router) | Frontend framework |
| TypeScript | Type safety |
| Tailwind CSS | Styling |
| shadcn/ui | Component library |
| Lucide Icons | Icon system |
| Recharts | Financial charts |
| React Hook Form + Zod | Forms & validation |
| TanStack Query | Server state management |

### Backend
| Technology | Purpose |
|---|---|
| NestJS | Backend framework |
| TypeScript | Type safety |
| Prisma | ORM |
| PostgreSQL | Primary database |
| Redis | Cache & queues |
| BullMQ | Background job processing |

### Infrastructure
| Technology | Purpose |
|---|---|
| Docker + Docker Compose | Local development |
| S3-compatible storage | File/document storage |
| pnpm workspaces | Monorepo management |

---

## 4. Monorepo Structure

```
investcore/
├── apps/
│   ├── web/           # Next.js frontend (investor + public)
│   └── api/           # NestJS backend
├── packages/
│   ├── ui/            # Shared UI components
│   ├── config/        # Shared configuration (brand, env)
│   ├── types/         # Shared TypeScript types
│   ├── validation/    # Shared Zod schemas
│   ├── eslint-config/ # ESLint configuration
│   └── tsconfig/      # TypeScript configuration
├── docs/              # Architecture documentation
├── infrastructure/    # Docker, K8s, deployment configs
└── scripts/           # Development & deployment scripts
```

---

## 5. Key Principles

1. **Financial Integrity First** — All financial operations use an immutable double-entry ledger. Balances are never mutated directly.
2. **Security by Default** — RBAC, audit logging, rate limiting, 2FA, and secure headers from day one.
3. **Provider Abstraction** — Payment, email, SMS, KYC, and storage providers are abstracted behind interfaces.
4. **Modularity** — Backend is a modular monolith; each domain is isolated and can be extracted later.
5. **No Fake Data in Production** — Seed data is clearly labeled; financial figures are never fabricated.

---

## 6. Legal Notice

> ⚠️ This software is a technical platform. It does not confer legal authorization to operate an investment business.
> Before launching in production, obtain appropriate legal and regulatory advice for your jurisdiction and investment model.
> Do not represent speculative returns as guaranteed profits without appropriate legal review.

---

## 7. Development Phases

See `/docs/DEVELOPMENT-ROADMAP.md` for the full phased development plan.

| Phase | Description | Status |
|---|---|---|
| 0 | Discovery & Architecture | 🔄 In Progress |
| 1 | Foundation & Environment | 🔄 In Progress |
| 2 | Database Schema | ⏳ Pending |
| 3 | Authentication & Users | ⏳ Pending |
| 4 | Financial Core (Ledger) | ⏳ Pending |
| 5 | Investment Engine | ⏳ Pending |
| 6 | Payments | ⏳ Pending |
| 7 | Withdrawals | ⏳ Pending |
| 8 | KYC | ⏳ Pending |
| 9 | Investor UI | ⏳ Pending |
| 10 | Admin UI | ⏳ Pending |
| 11 | Notifications & Reporting | ⏳ Pending |
| 12 | Security Hardening | ⏳ Pending |
| 13 | Testing | ⏳ Pending |
| 14 | Production Hardening | ⏳ Pending |
