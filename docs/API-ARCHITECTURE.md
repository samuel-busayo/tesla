# INVESTCORE — API Architecture

> **Version:** 0.1.0 | **Last Updated:** 2026-08-10

---

## 1. API Design Principles

- **Versioning:** URL-based (`/api/v1/...`)
- **Protocol:** REST initially; GraphQL subscription layer for real-time features (future)
- **Documentation:** OpenAPI 3.0 via `@nestjs/swagger`, auto-generated, served at `/api/docs`
- **Auth:** Bearer JWT (access token) via Authorization header OR HTTP-only cookie
- **Consistency:** All responses follow a standardized envelope

---

## 2. Response Envelope

### Success
```json
{
  "success": true,
  "data": { ... },
  "meta": {
    "requestId": "req_abc123",
    "timestamp": "2026-08-10T12:00:00Z",
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 142,
      "totalPages": 8
    }
  }
}
```

### Error
```json
{
  "success": false,
  "error": {
    "code": "INSUFFICIENT_BALANCE",
    "message": "Your wallet balance is insufficient for this operation.",
    "requestId": "req_abc123",
    "timestamp": "2026-08-10T12:00:00Z",
    "details": [
      {
        "field": "amount",
        "message": "Amount exceeds available balance"
      }
    ]
  }
}
```

---

## 3. API Routes

### Public
```
GET  /api/v1/investments/products          List public investment products
GET  /api/v1/investments/products/:slug    Get investment product detail
GET  /api/v1/news                          List news articles
GET  /api/v1/news/:slug                    Get news article
GET  /api/v1/settings/public               Get public platform settings
GET  /health                               Health check
GET  /health/ready                         Readiness check
```

### Auth
```
POST /api/v1/auth/register                 Register new user
POST /api/v1/auth/login                    Login
POST /api/v1/auth/logout                   Logout
POST /api/v1/auth/refresh                  Refresh access token
POST /api/v1/auth/verify-email             Verify email with OTP/token
POST /api/v1/auth/resend-verification      Resend email verification
POST /api/v1/auth/forgot-password          Request password reset
POST /api/v1/auth/reset-password           Reset password with token
POST /api/v1/auth/2fa/setup                Setup 2FA
POST /api/v1/auth/2fa/verify               Verify 2FA code
POST /api/v1/auth/2fa/disable              Disable 2FA
```

### Users (Investor)
```
GET  /api/v1/users/me                      Get current user profile
PUT  /api/v1/users/me                      Update profile
PUT  /api/v1/users/me/password             Change password
GET  /api/v1/users/me/sessions             List active sessions
DEL  /api/v1/users/me/sessions/:id         Revoke session
```

### KYC
```
GET  /api/v1/kyc/status                    Get KYC status
POST /api/v1/kyc/submit                    Submit KYC data
POST /api/v1/kyc/documents                 Upload KYC document
```

### Wallet
```
GET  /api/v1/wallet                        Get wallet balance & summary
GET  /api/v1/wallet/ledger                 Get ledger entries (paginated)
```

### Deposits
```
POST /api/v1/deposits/initialize           Initialize deposit with payment provider
GET  /api/v1/deposits                      List user deposits
GET  /api/v1/deposits/:id                  Get deposit detail
POST /api/v1/webhooks/paystack             Paystack webhook
POST /api/v1/webhooks/flutterwave          Flutterwave webhook
```

### Withdrawals
```
POST /api/v1/withdrawals                   Request withdrawal
GET  /api/v1/withdrawals                   List user withdrawals
GET  /api/v1/withdrawals/:id               Get withdrawal detail
```

### Investments
```
GET  /api/v1/investments                   List user investments
GET  /api/v1/investments/:id               Get investment detail
POST /api/v1/investments                   Create investment
GET  /api/v1/portfolio                     Get portfolio summary
GET  /api/v1/portfolio/performance         Get portfolio performance chart data
GET  /api/v1/portfolio/allocations         Get portfolio allocation breakdown
```

### Bank Accounts
```
GET  /api/v1/bank-accounts                 List bank accounts
POST /api/v1/bank-accounts                 Add bank account
DEL  /api/v1/bank-accounts/:id             Remove bank account
POST /api/v1/bank-accounts/:id/verify      Verify bank account
PUT  /api/v1/bank-accounts/:id/primary     Set as primary
```

### Transactions
```
GET  /api/v1/transactions                  List transactions (paginated, filterable)
GET  /api/v1/transactions/:id              Get transaction detail
GET  /api/v1/transactions/export           Export as CSV/PDF
```

### Notifications
```
GET  /api/v1/notifications                 List notifications
PUT  /api/v1/notifications/:id/read        Mark as read
PUT  /api/v1/notifications/read-all        Mark all as read
```

### Referrals
```
GET  /api/v1/referrals                     Get referral info & stats
GET  /api/v1/referrals/history             Referral history
```

---

### Admin API

```
# Users
GET    /api/v1/admin/users                 List all users (search, filter, paginate)
GET    /api/v1/admin/users/:id             Get user detail
PUT    /api/v1/admin/users/:id/status      Update user status
POST   /api/v1/admin/users/:id/roles       Assign role

# KYC
GET    /api/v1/admin/kyc                   List KYC submissions
GET    /api/v1/admin/kyc/:id               Get KYC detail
POST   /api/v1/admin/kyc/:id/approve       Approve KYC
POST   /api/v1/admin/kyc/:id/reject        Reject KYC

# Investment Products
GET    /api/v1/admin/products              List investment products
POST   /api/v1/admin/products              Create product
PUT    /api/v1/admin/products/:id          Update product
PUT    /api/v1/admin/products/:id/status   Update product status

# Deposits
GET    /api/v1/admin/deposits              List all deposits
POST   /api/v1/admin/deposits/:id/confirm  Manually confirm deposit

# Withdrawals
GET    /api/v1/admin/withdrawals           List all withdrawals
POST   /api/v1/admin/withdrawals/:id/approve  Approve withdrawal
POST   /api/v1/admin/withdrawals/:id/reject   Reject withdrawal

# Ledger
GET    /api/v1/admin/ledger/accounts       List ledger accounts
GET    /api/v1/admin/ledger/transactions   List ledger transactions
POST   /api/v1/admin/ledger/reconcile      Run reconciliation

# Reports
GET    /api/v1/admin/reports/transactions  Transaction report
GET    /api/v1/admin/reports/deposits      Deposit report
GET    /api/v1/admin/reports/withdrawals   Withdrawal report
GET    /api/v1/admin/reports/investments   Investment report
GET    /api/v1/admin/reports/users         User report
GET    /api/v1/admin/reports/revenue       Revenue report

# Audit
GET    /api/v1/admin/audit-logs            List audit logs

# Settings
GET    /api/v1/admin/settings              Get all settings
PUT    /api/v1/admin/settings/:key         Update setting
```

---

## 4. Error Codes

```typescript
export enum ApiErrorCode {
  // Auth
  UNAUTHORIZED            = 'UNAUTHORIZED',
  FORBIDDEN               = 'FORBIDDEN',
  TOKEN_EXPIRED           = 'TOKEN_EXPIRED',
  INVALID_CREDENTIALS     = 'INVALID_CREDENTIALS',
  ACCOUNT_LOCKED          = 'ACCOUNT_LOCKED',
  EMAIL_NOT_VERIFIED      = 'EMAIL_NOT_VERIFIED',
  TWO_FACTOR_REQUIRED     = 'TWO_FACTOR_REQUIRED',

  // Validation
  VALIDATION_ERROR        = 'VALIDATION_ERROR',
  NOT_FOUND               = 'NOT_FOUND',
  CONFLICT                = 'CONFLICT',

  // Financial
  INSUFFICIENT_BALANCE    = 'INSUFFICIENT_BALANCE',
  DUPLICATE_TRANSACTION   = 'DUPLICATE_TRANSACTION',
  INVALID_AMOUNT          = 'INVALID_AMOUNT',
  PAYMENT_FAILED          = 'PAYMENT_FAILED',
  WITHDRAWAL_LIMIT        = 'WITHDRAWAL_LIMIT',

  // KYC
  KYC_REQUIRED            = 'KYC_REQUIRED',
  KYC_PENDING             = 'KYC_PENDING',
  KYC_REJECTED            = 'KYC_REJECTED',

  // System
  INTERNAL_ERROR          = 'INTERNAL_ERROR',
  SERVICE_UNAVAILABLE     = 'SERVICE_UNAVAILABLE',
  RATE_LIMITED            = 'RATE_LIMITED',
}
```

---

## 5. Rate Limiting

| Endpoint Group | Limit |
|---|---|
| Auth (login) | 10 req / 15 min per IP |
| Auth (register) | 5 req / hour per IP |
| Password reset | 3 req / hour per email |
| Payment initialization | 5 req / min per user |
| General API | 100 req / min per user |
| Webhook endpoints | No limit (verified by signature) |
| Admin API | 200 req / min per admin |

---

## 6. Authentication Flow

```
1. POST /auth/login
   → Returns: { accessToken, expiresIn }
   → Sets: HttpOnly cookie (refreshToken)

2. All protected requests:
   → Authorization: Bearer <accessToken>

3. Token expired:
   → POST /auth/refresh (uses cookie)
   → Returns: new { accessToken }

4. Logout:
   → POST /auth/logout
   → Invalidates session in DB
   → Clears cookie
```
