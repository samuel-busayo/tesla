# INVESTCORE — Development Roadmap

> **Version:** 0.1.0 | **Last Updated:** 2026-08-10

---

## Phase 0 — Discovery & Architecture ✅ In Progress

- [x] Workspace audit
- [x] Architecture documentation
- [x] Database schema design
- [x] Financial ledger design
- [x] API architecture design
- [ ] Monorepo initialization
- [ ] Docker environment

---

## Phase 1 — Foundation & Environment

**Goal:** Fully working local development environment

- [ ] Initialize pnpm monorepo
- [ ] Set up shared TypeScript configs (`packages/tsconfig`)
- [ ] Set up shared ESLint configs (`packages/eslint-config`)
- [ ] Initialize Next.js 15 app (`apps/web`)
- [ ] Initialize NestJS app (`apps/api`)
- [ ] Configure Tailwind CSS + shadcn/ui
- [ ] Configure Docker Compose (PostgreSQL, Redis, MinIO)
- [ ] Create `.env.example` files
- [ ] Create development scripts

---

## Phase 2 — Database

**Goal:** Complete, seeded database running locally

- [ ] Prisma schema implementation (all models)
- [ ] Initial migration
- [ ] Index creation
- [ ] Seed script — roles and permissions
- [ ] Seed script — platform ledger accounts
- [ ] Seed script — investment products
- [ ] Seed script — demo users
- [ ] Seed script — demo transactions

---

## Phase 3 — Authentication & Users

**Goal:** Secure, working auth system

- [ ] User registration
- [ ] Email verification
- [ ] Login (email + password)
- [ ] JWT access token + refresh token
- [ ] HTTP-only cookie session
- [ ] Logout + session revocation
- [ ] Password reset flow
- [ ] RBAC implementation
- [ ] 2FA setup + verification (TOTP)
- [ ] Device management
- [ ] Auth guards and decorators

---

## Phase 4 — Financial Core

**Goal:** Immutable, auditable ledger running

- [ ] Ledger account initialization
- [ ] Double-entry ledger service
- [ ] Idempotency enforcement
- [ ] Balance derivation queries
- [ ] Wallet balance API
- [ ] Ledger statement API
- [ ] Transaction recording
- [ ] Reversal support
- [ ] Ledger audit logging

---

## Phase 5 — Investment Engine

**Goal:** Full investment lifecycle working

- [ ] Investment product CRUD (admin)
- [ ] Product listing API (public + investor)
- [ ] Investment creation + validation
- [ ] Investment ledger entries
- [ ] Investment status lifecycle
- [ ] Return calculation and posting
- [ ] Maturity processing
- [ ] Investment cancellation
- [ ] Portfolio summary API
- [ ] Portfolio performance chart data

---

## Phase 6 — Payments (Deposits)

**Goal:** Working deposit flow with webhook processing

- [ ] Payment provider interface
- [ ] Paystack adapter
- [ ] Flutterwave adapter (stub)
- [ ] Deposit initialization API
- [ ] Webhook endpoint
- [ ] Webhook signature verification
- [ ] Idempotent webhook processing
- [ ] Deposit ledger entries on confirmation
- [ ] Deposit status tracking

---

## Phase 7 — Withdrawals

**Goal:** Secure, admin-approved withdrawal flow

- [ ] Withdrawal request API
- [ ] Balance validation
- [ ] Ledger reservation on request
- [ ] Admin approval API
- [ ] Admin rejection API
- [ ] Payment provider disbursement (stub)
- [ ] Ledger settlement on completion
- [ ] Reversal on failure
- [ ] Withdrawal notifications

---

## Phase 8 — KYC

**Goal:** KYC workflow with admin review

- [ ] KYC profile creation
- [ ] Document upload (secure, S3)
- [ ] KYC status tracking
- [ ] Admin KYC review interface
- [ ] Admin approve/reject API
- [ ] KYC requirement enforcement (investment gating)

---

## Phase 9 — Investor UI

**Goal:** Full investor-facing Next.js application

- [ ] Design system (tokens, CSS variables)
- [ ] Shared layout components
- [ ] Public website — homepage
- [ ] Public website — investments listing
- [ ] Public website — investment detail
- [ ] Public website — how it works
- [ ] Public website — news
- [ ] Auth pages — login, register, verify, reset
- [ ] Investor dashboard — overview
- [ ] Investor dashboard — portfolio
- [ ] Investor dashboard — investments
- [ ] Investor dashboard — wallet
- [ ] Investor dashboard — deposit flow
- [ ] Investor dashboard — withdrawal flow
- [ ] Investor dashboard — transactions
- [ ] Investor dashboard — statements
- [ ] Investor dashboard — KYC flow
- [ ] Investor dashboard — profile
- [ ] Investor dashboard — security settings

---

## Phase 10 — Admin UI

**Goal:** Full admin dashboard

- [ ] Admin layout + navigation
- [ ] Admin dashboard overview
- [ ] User management
- [ ] KYC review
- [ ] Investment product management
- [ ] Deposit monitoring + approval
- [ ] Withdrawal management
- [ ] Ledger viewer
- [ ] Reconciliation tools
- [ ] Reports
- [ ] Audit log viewer
- [ ] System settings
- [ ] Role management

---

## Phase 11 — Notifications & Reporting

**Goal:** Notification system and downloadable reports

- [ ] Notification service
- [ ] Email provider interface + SendGrid adapter
- [ ] Email templates
- [ ] In-app notification API
- [ ] BullMQ notification queue
- [ ] PDF report generation
- [ ] CSV export
- [ ] Statement generation

---

## Phase 12 — Security Hardening

**Goal:** Production-ready security posture

- [ ] Rate limiting (per-IP, per-user)
- [ ] Brute force protection
- [ ] CORS configuration
- [ ] Security headers (helmet)
- [ ] Input sanitization audit
- [ ] File upload security
- [ ] Permission audit
- [ ] Webhook security audit
- [ ] Dependency vulnerability scan

---

## Phase 13 — Testing

**Goal:** Comprehensive test coverage

- [ ] Unit tests — financial calculations
- [ ] Unit tests — ledger operations
- [ ] Unit tests — investment lifecycle
- [ ] Unit tests — auth
- [ ] Integration tests — database
- [ ] Integration tests — payment webhook flow
- [ ] Integration tests — deposit flow
- [ ] Integration tests — withdrawal flow
- [ ] E2E — registration to investment
- [ ] E2E — deposit flow
- [ ] E2E — admin approval flow

---

## Phase 14 — Production Hardening

**Goal:** Ready for production deployment

- [ ] Structured logging
- [ ] Sentry integration
- [ ] Health check endpoints
- [ ] Deployment documentation
- [ ] CI/CD pipeline configuration
- [ ] Environment separation
- [ ] Backup strategy documentation
- [ ] Disaster recovery plan
