# INVESTCORE — Security Architecture

> **Version:** 0.1.0 | **Last Updated:** 2026-08-10

---

## 1. Authentication

### Password Security
- **Hashing:** bcrypt, cost factor 12
- **Validation:** Minimum 8 characters, requires uppercase, lowercase, number, special character
- **No password stored in plaintext** at any stage

### JWT Tokens
- **Access Token:** 15-minute expiry, signed with RS256 (asymmetric)
- **Refresh Token:** 7-day expiry, stored in DB, HTTP-only Secure SameSite=Strict cookie
- **Token Rotation:** New refresh token issued on each refresh
- **Revocation:** Session invalidated in DB on logout; Redis blacklist for access tokens within expiry window

### Session Management
- Sessions tracked in `sessions` table with device context
- Users can view and revoke active sessions
- Suspicious login detection (new device, new location)
- Admin can force-logout any user

---

## 2. Authorization (RBAC)

### Roles
```
SUPER_ADMIN     — Full platform access
ADMIN           — Standard admin access
COMPLIANCE      — KYC & compliance review
SUPPORT         — Read-only user support
INVESTOR        — Standard investor access (default)
```

### Permission Enforcement
- Every API endpoint decorated with `@RequirePermissions()`
- Permission check performed in NestJS Guard
- Admin routes require both auth + admin role
- Financial operations require additional KYC verification

---

## 3. Rate Limiting

| Endpoint | Limit | Window |
|---|---|---|
| POST /auth/login | 10 requests | 15 minutes |
| POST /auth/register | 5 requests | 1 hour |
| POST /auth/forgot-password | 3 requests | 1 hour |
| POST /deposits/initialize | 5 requests | 1 minute |
| General API (per user) | 100 requests | 1 minute |
| Admin API (per admin) | 200 requests | 1 minute |
| Webhooks | No limit | — |

Implemented via `@nestjs/throttler` + Redis store.

After 5 failed logins: temporary account lock (15 min), then escalating.

---

## 4. CORS Configuration

```typescript
app.enableCors({
  origin: process.env.ALLOWED_ORIGINS.split(','),
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID'],
});
```

---

## 5. Security Headers (Helmet)

```typescript
app.use(helmet({
  contentSecurityPolicy: { ... },
  crossOriginEmbedderPolicy: true,
  crossOriginOpenerPolicy: true,
  crossOriginResourcePolicy: { policy: 'same-origin' },
  hsts: { maxAge: 31536000, includeSubDomains: true, preload: true },
  noSniff: true,
  frameguard: { action: 'deny' },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
}));
```

---

## 6. Input Validation

- All API inputs validated via Zod (shared schemas) + class-validator
- `ValidationPipe` global in NestJS with `whitelist: true, forbidNonWhitelisted: true`
- SQL injection: prevented by Prisma parameterized queries (no raw SQL string interpolation)
- XSS: Output encoding in Next.js; `DOMPurify` for any rich text rendering

---

## 7. File Upload Security

- File type validation by MIME type AND magic bytes (not just extension)
- Max file size: 10MB for KYC documents
- Files stored in S3 with private ACL
- Access via time-limited signed URLs (15 minutes)
- Filenames sanitized and replaced with UUIDs
- Virus scanning architecture: ClamAV or cloud-based AV (future)

---

## 8. Financial Security

- **Idempotency:** Every financial operation requires unique idempotency key
- **Double-spend prevention:** Ledger reservations before withdrawal processing
- **Server-side verification:** Never trust client payment callbacks
- **Webhook signature verification:** HMAC-SHA512 for Paystack; verify before processing
- **No floating point:** All monetary values as BIGINT in minor units
- **Admin approval:** Withdrawals above threshold require admin approval

---

## 9. Webhook Security

```typescript
// Paystack webhook verification
const hash = crypto
  .createHmac('sha512', process.env.PAYSTACK_SECRET_KEY)
  .update(JSON.stringify(payload))
  .digest('hex');

if (hash !== req.headers['x-paystack-signature']) {
  throw new UnauthorizedException('Invalid webhook signature');
}
```

- Event IDs stored and checked for replay attacks
- Processing is idempotent; duplicate events ignored

---

## 10. Secrets Management

- All secrets via environment variables
- `.env` files never committed to version control
- `.env.example` maintained with placeholder values
- Production: use platform secrets manager (AWS Secrets Manager, etc.)
- Database passwords, JWT secrets, API keys rotated regularly

---

## 11. Audit Logging

All sensitive operations logged to `audit_logs` table with:
- Actor (user ID + email)
- Action code
- Target entity
- Before/after state
- IP address
- User agent
- Request ID
- Timestamp

**Logged Actions:**
```
AUTH: LOGIN, LOGOUT, FAILED_LOGIN, PASSWORD_CHANGE, 2FA_ENABLED, 2FA_DISABLED
KYC: SUBMITTED, APPROVED, REJECTED
FINANCIAL: DEPOSIT_CONFIRMED, INVESTMENT_CREATED, WITHDRAWAL_REQUESTED,
           WITHDRAWAL_APPROVED, WITHDRAWAL_REJECTED, LEDGER_ADJUSTMENT
ADMIN: USER_SUSPENDED, USER_UNSUSPENDED, ROLE_CHANGED, SETTINGS_CHANGED,
       PRODUCT_CREATED, PRODUCT_MODIFIED
```

---

## 12. 2FA Architecture

- **TOTP:** RFC 6238, 30-second window, 6-digit code
- **Library:** `speakeasy` or `otpauth`
- **Secret:** Encrypted at rest using AES-256-GCM
- **Backup Codes:** 8 single-use codes, bcrypt-hashed
- **Enforcement:** Required for admin accounts; optional for investors

---

## 13. Data Privacy

- KYC documents accessed only via signed URLs
- PII fields (DOB, address) encrypted at field level where practical
- Soft-delete with data retention per policy
- GDPR erasure: anonymize PII on erasure request, preserve financial records
- Audit logs pseudonymized after retention period

---

## 14. Compliance Notes

> ⚠️ **Important:** This security architecture addresses technical security.
> It does not substitute for legal/regulatory compliance requirements specific to
> your jurisdiction. Consult qualified legal counsel before launch.

Areas requiring legal review:
- KYC/AML requirements
- Data protection regulations (NDPR/GDPR)
- Financial services licensing
- Investment product regulations
- Consumer protection requirements
