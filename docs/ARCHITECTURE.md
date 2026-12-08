# INVESTCORE — System Architecture

> **Version:** 0.1.0 | **Last Updated:** 2026-08-10

---

## 1. Architecture Decision: Modular Monolith

**Decision:** Start as a modular monolith. Extract to microservices only when specific scaling bottlenecks are identified.

**Rationale:**
- Faster development velocity in early stages
- Easier debugging and tracing across modules
- Shared database transactions for financial integrity
- Lower operational complexity (no service mesh, distributed tracing overhead)
- Modules are isolated enough to be extracted later

---

## 2. Monorepo Structure

```
investcore/
├── apps/
│   ├── web/                    # Next.js 15 — Public website + Investor dashboard
│   │   ├── src/
│   │   │   ├── app/            # App Router pages
│   │   │   │   ├── (public)/   # Public marketing pages
│   │   │   │   ├── (auth)/     # Authentication pages
│   │   │   │   ├── (investor)/ # Investor dashboard
│   │   │   │   └── (admin)/    # Admin dashboard
│   │   │   ├── components/     # App-specific components
│   │   │   ├── lib/            # Utilities, API client
│   │   │   ├── hooks/          # Custom React hooks
│   │   │   ├── styles/         # Global styles, design tokens
│   │   │   └── types/          # App-specific types
│   │   └── public/             # Static assets
│   │
│   └── api/                    # NestJS — REST API
│       └── src/
│           ├── modules/
│           │   ├── auth/
│           │   ├── users/
│           │   ├── kyc/
│           │   ├── roles/
│           │   ├── permissions/
│           │   ├── wallets/
│           │   ├── ledger/
│           │   ├── investments/
│           │   ├── investment-products/
│           │   ├── payments/
│           │   ├── deposits/
│           │   ├── withdrawals/
│           │   ├── bank-accounts/
│           │   ├── transactions/
│           │   ├── portfolio/
│           │   ├── notifications/
│           │   ├── referrals/
│           │   ├── reports/
│           │   ├── documents/
│           │   ├── news/
│           │   ├── admin/
│           │   ├── audit/
│           │   └── settings/
│           ├── common/          # Shared guards, interceptors, decorators
│           ├── config/          # Configuration modules
│           ├── database/        # Prisma service & migrations
│           └── main.ts
│
├── packages/
│   ├── ui/                     # Shared React component library
│   ├── config/                 # Brand tokens, environment schemas
│   ├── types/                  # Shared TypeScript types (DTOs, models)
│   ├── validation/             # Shared Zod schemas
│   ├── eslint-config/          # Shared ESLint config
│   └── tsconfig/               # Shared TypeScript configs
│
├── docs/                       # Architecture documentation
├── infrastructure/             # Docker Compose, deployment configs
└── scripts/                    # Dev & deployment scripts
```

---

## 3. Backend Module Architecture

Each NestJS module follows this structure:

```
module-name/
├── dto/                    # Data Transfer Objects (input validation)
├── entities/               # Database entity definitions (Prisma models)
├── module-name.module.ts   # NestJS module definition
├── module-name.controller.ts  # HTTP endpoints (thin)
├── module-name.service.ts  # Business logic
├── module-name.repository.ts  # Data access layer
└── module-name.types.ts    # Module-specific types
```

**Rules:**
- Controllers handle HTTP, delegate to services
- Services contain all business logic
- Repositories handle all Prisma/database operations
- No circular dependencies between modules
- Financial operations require dedicated service methods

---

## 4. Frontend Architecture

```
apps/web/src/app/
├── (public)/               # Route group: public marketing site
│   ├── page.tsx            # Homepage /
│   ├── about/
│   ├── how-it-works/
│   ├── investments/
│   ├── news/
│   ├── faq/
│   ├── contact/
│   └── legal/
│
├── (auth)/                 # Route group: authentication
│   ├── login/
│   ├── register/
│   ├── verify-email/
│   ├── forgot-password/
│   ├── reset-password/
│   └── 2fa/
│
├── (investor)/             # Route group: investor dashboard
│   ├── layout.tsx          # Dashboard layout with sidebar
│   ├── dashboard/
│   ├── portfolio/
│   ├── investments/
│   ├── wallet/
│   ├── deposit/
│   ├── withdraw/
│   ├── transactions/
│   ├── statements/
│   ├── notifications/
│   ├── referrals/
│   ├── profile/
│   ├── security/
│   ├── bank-accounts/
│   └── settings/
│
└── (admin)/                # Route group: admin dashboard
    ├── layout.tsx          # Admin layout
    ├── admin/
    ├── admin/users/
    ├── admin/kyc/
    ├── admin/investments/
    ├── admin/deposits/
    ├── admin/withdrawals/
    ├── admin/transactions/
    ├── admin/ledger/
    ├── admin/reconciliation/
    ├── admin/reports/
    ├── admin/news/
    ├── admin/documents/
    ├── admin/notifications/
    ├── admin/audit-logs/
    ├── admin/settings/
    ├── admin/roles/
    └── admin/system-health/
```

---

## 5. API Architecture

- **Versioning:** URL-based (`/api/v1/...`)
- **Auth:** JWT access tokens + refresh tokens via HTTP-only cookies
- **Documentation:** OpenAPI/Swagger at `/api/docs`
- **Response Format:** Standardized `{ success, data, meta, error }` envelope
- **Error Format:** `{ success: false, error: { code, message, requestId, details } }`

---

## 6. Data Flow — Financial Transaction

```
Client Request
     │
     ▼
[API Gateway / Rate Limiter]
     │
     ▼
[Controller] — validates input, extracts auth context
     │
     ▼
[Service] — business logic, idempotency check
     │
     ├──► [Idempotency Store (Redis)] — check/store
     │
     ├──► [PostgreSQL Transaction BEGIN]
     │         │
     │         ├──► [Validate balances]
     │         ├──► [Create Ledger Entries (double-entry)]
     │         ├──► [Create Transaction Record]
     │         ├──► [Update Investment/Deposit/Withdrawal]
     │         └──► [COMMIT]
     │
     ├──► [Audit Log Entry]
     │
     └──► [Notification Event → BullMQ]
               │
               ▼
         [Notification Worker] → Email / In-app
```

---

## 7. External Service Abstractions

All external services are behind provider interfaces:

| Service | Interface | Adapters |
|---|---|---|
| Payment | `IPaymentProvider` | Paystack, Flutterwave, BankTransfer |
| Email | `IEmailProvider` | SendGrid, Mailgun, SMTP |
| SMS | `ISmsProvider` | Twilio, Africa's Talking |
| KYC | `IKycProvider` | Smile Identity, Youverify, Manual |
| Storage | `IStorageProvider` | AWS S3, MinIO (local dev) |

---

## 8. Security Architecture

- **Authentication:** JWT (15m access) + Refresh Token (7d) via HTTP-only Secure cookies
- **Authorization:** RBAC with fine-grained permissions per module
- **Rate Limiting:** Per-IP and per-user, enforced at API layer
- **2FA:** TOTP via authenticator app; SMS fallback
- **Audit Logging:** All sensitive actions recorded with actor, action, target, timestamp, IP
- **Webhook Security:** HMAC signature verification; idempotency via webhook event IDs
- **File Security:** Signed URLs for document access; never public URLs
- **Database:** Parameterized queries via Prisma; no raw SQL string interpolation
- **Secrets:** Environment variables only; `.env.example` maintained; no secrets in source

---

## 9. Infrastructure

- **Local Dev:** Docker Compose (PostgreSQL, Redis, MinIO)
- **Package Manager:** pnpm workspaces
- **CI/CD:** GitHub Actions ready (lint → test → build → deploy)
- **Environments:** development → staging → production
- **Monitoring:** Structured JSON logging; Sentry-compatible error tracking
- **Health Checks:** `/health` and `/health/ready` endpoints
