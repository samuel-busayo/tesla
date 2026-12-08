# INVESTCORE — Database Architecture

> **Version:** 0.1.0 | **Last Updated:** 2026-08-10

---

## 1. Database Technology Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Database | PostgreSQL 16 | ACID compliance, strong JSON support, financial-grade reliability |
| ORM | Prisma | Type-safe queries, excellent migration tooling, schema-as-code |
| Monetary Storage | BIGINT (minor units) | Avoids floating-point precision errors |
| UUIDs | gen_random_uuid() | Unpredictable IDs, suitable for financial records |
| Timestamps | TIMESTAMPTZ | Timezone-aware, consistent audit trail |
| Soft Deletes | Selective | Only for user-facing data; financial records are never deleted |

---

## 2. Schema Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        IDENTITY LAYER                           │
│  users → user_profiles → roles → permissions → role_permissions │
│  sessions → devices → two_factor_methods                        │
└─────────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────────┐
│                          KYC LAYER                              │
│  kyc_profiles → kyc_documents → kyc_verifications               │
└─────────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────────┐
│                      FINANCIAL LAYER                            │
│  bank_accounts                                                  │
│  wallets → ledger_accounts → ledger_transactions → ledger_entries│
└─────────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────────┐
│                     INVESTMENT LAYER                            │
│  investment_products → investment_terms → investment_product_docs│
│  investments → investment_events → investment_returns           │
│  investment_maturities                                          │
└─────────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────────┐
│                      PAYMENT LAYER                              │
│  deposits → withdrawals → payments → payment_attempts           │
│  payment_webhooks                                               │
└─────────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────────┐
│                     REPORTING LAYER                             │
│  portfolio_snapshots → transactions → notifications             │
│  audit_logs → referrals → news → documents → platform_settings  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 3. Prisma Schema

```prisma
// ============================================================
// ENUMS
// ============================================================

enum UserStatus {
  ACTIVE
  SUSPENDED
  BANNED
  PENDING_VERIFICATION
  CLOSED
}

enum KycStatus {
  NOT_STARTED
  IN_PROGRESS
  PENDING_REVIEW
  APPROVED
  REJECTED
  EXPIRED
}

enum InvestmentStatus {
  PENDING
  ACTIVE
  MATURED
  CANCELLED
  FAILED
}

enum DepositStatus {
  PENDING
  PROCESSING
  COMPLETED
  FAILED
  REFUNDED
}

enum WithdrawalStatus {
  PENDING
  PROCESSING
  COMPLETED
  FAILED
  REJECTED
  REVERSED
}

enum LedgerAccountType {
  ASSET
  LIABILITY
  EQUITY
  REVENUE
  EXPENSE
}

enum LedgerEntryType {
  DEBIT
  CREDIT
}

enum LedgerTransactionStatus {
  PENDING
  POSTED
  REVERSED
  FAILED
}

enum LedgerTransactionType {
  DEPOSIT
  INVESTMENT
  RETURN
  FEE
  WITHDRAWAL_RESERVATION
  WITHDRAWAL_SETTLEMENT
  WITHDRAWAL_REVERSAL
  REFUND
  ADJUSTMENT
  TRANSFER
}

enum NotificationType {
  EMAIL
  IN_APP
  SMS
}

enum NotificationStatus {
  PENDING
  SENT
  FAILED
  READ
}

// ============================================================
// IDENTITY
// ============================================================

model User {
  id                String        @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  email             String        @unique
  phone             String?       @unique
  passwordHash      String        @map("password_hash")
  emailVerifiedAt   DateTime?     @map("email_verified_at")
  phoneVerifiedAt   DateTime?     @map("phone_verified_at")
  status            UserStatus    @default(PENDING_VERIFICATION)
  kycStatus         KycStatus     @default(NOT_STARTED) @map("kyc_status")
  referralCode      String        @unique @map("referral_code")
  referredById      String?       @map("referred_by_id") @db.Uuid
  lastLoginAt       DateTime?     @map("last_login_at")
  createdAt         DateTime      @default(now()) @map("created_at")
  updatedAt         DateTime      @updatedAt @map("updated_at")
  deletedAt         DateTime?     @map("deleted_at")

  profile           UserProfile?
  sessions          Session[]
  userRoles         UserRole[]
  kycProfile        KycProfile?
  wallet            Wallet?
  bankAccounts      BankAccount[]
  investments       Investment[]
  deposits          Deposit[]
  withdrawals       Withdrawal[]
  notifications     Notification[]
  referredBy        User?         @relation("Referrals", fields: [referredById], references: [id])
  referrals         User[]        @relation("Referrals")
  referralRewards   Referral[]
  twoFactorMethods  TwoFactorMethod[]
  auditLogs         AuditLog[]    @relation("AuditActor")
  ledgerAccounts    LedgerAccount[]

  @@map("users")
}

model UserProfile {
  id              String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId          String    @unique @map("user_id") @db.Uuid
  firstName       String    @map("first_name")
  lastName        String    @map("last_name")
  dateOfBirth     DateTime? @map("date_of_birth") @db.Date
  gender          String?
  nationality     String?
  address         Json?
  avatarUrl       String?   @map("avatar_url")
  createdAt       DateTime  @default(now()) @map("created_at")
  updatedAt       DateTime  @updatedAt @map("updated_at")

  user            User      @relation(fields: [userId], references: [id])

  @@map("user_profiles")
}

model Role {
  id          String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  name        String    @unique
  description String?
  isSystem    Boolean   @default(false) @map("is_system")
  createdAt   DateTime  @default(now()) @map("created_at")

  permissions RolePermission[]
  userRoles   UserRole[]

  @@map("roles")
}

model Permission {
  id          String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  code        String    @unique
  name        String
  module      String
  description String?

  rolePermissions RolePermission[]

  @@map("permissions")
}

model RolePermission {
  roleId        String  @map("role_id") @db.Uuid
  permissionId  String  @map("permission_id") @db.Uuid

  role          Role        @relation(fields: [roleId], references: [id])
  permission    Permission  @relation(fields: [permissionId], references: [id])

  @@id([roleId, permissionId])
  @@map("role_permissions")
}

model UserRole {
  userId    String  @map("user_id") @db.Uuid
  roleId    String  @map("role_id") @db.Uuid
  grantedAt DateTime @default(now()) @map("granted_at")
  grantedBy String? @map("granted_by") @db.Uuid

  user      User    @relation(fields: [userId], references: [id])
  role      Role    @relation(fields: [roleId], references: [id])

  @@id([userId, roleId])
  @@map("user_roles")
}

model Session {
  id            String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId        String    @map("user_id") @db.Uuid
  refreshToken  String    @unique @map("refresh_token")
  deviceId      String?   @map("device_id") @db.Uuid
  ipAddress     String?   @map("ip_address")
  userAgent     String?   @map("user_agent")
  isActive      Boolean   @default(true) @map("is_active")
  expiresAt     DateTime  @map("expires_at")
  createdAt     DateTime  @default(now()) @map("created_at")
  lastUsedAt    DateTime  @default(now()) @map("last_used_at")

  user          User      @relation(fields: [userId], references: [id])
  device        Device?   @relation(fields: [deviceId], references: [id])

  @@map("sessions")
}

model Device {
  id          String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId      String    @map("user_id") @db.Uuid
  name        String?
  type        String?
  os          String?
  browser     String?
  isVerified  Boolean   @default(false) @map("is_verified")
  lastSeenAt  DateTime  @default(now()) @map("last_seen_at")
  createdAt   DateTime  @default(now()) @map("created_at")

  sessions    Session[]

  @@map("devices")
}

model TwoFactorMethod {
  id          String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId      String    @map("user_id") @db.Uuid
  type        String    // TOTP, SMS
  isEnabled   Boolean   @default(false) @map("is_enabled")
  secret      String?   // encrypted TOTP secret
  backupCodes Json?     @map("backup_codes")
  verifiedAt  DateTime? @map("verified_at")
  createdAt   DateTime  @default(now()) @map("created_at")

  user        User      @relation(fields: [userId], references: [id])

  @@map("two_factor_methods")
}

// ============================================================
// KYC
// ============================================================

model KycProfile {
  id              String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId          String    @unique @map("user_id") @db.Uuid
  status          KycStatus @default(NOT_STARTED)
  reviewedAt      DateTime? @map("reviewed_at")
  reviewedBy      String?   @map("reviewed_by") @db.Uuid
  rejectionReason String?   @map("rejection_reason")
  tier            Int       @default(1)
  createdAt       DateTime  @default(now()) @map("created_at")
  updatedAt       DateTime  @updatedAt @map("updated_at")

  user            User              @relation(fields: [userId], references: [id])
  documents       KycDocument[]
  verifications   KycVerification[]

  @@map("kyc_profiles")
}

model KycDocument {
  id            String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  kycProfileId  String    @map("kyc_profile_id") @db.Uuid
  type          String    // NATIONAL_ID, PASSPORT, DRIVERS_LICENSE, UTILITY_BILL, SELFIE
  fileKey       String    @map("file_key")  // S3 key, never public URL
  mimeType      String    @map("mime_type")
  status        String    @default("PENDING")
  metadata      Json?
  uploadedAt    DateTime  @default(now()) @map("uploaded_at")
  reviewedAt    DateTime? @map("reviewed_at")

  kycProfile    KycProfile @relation(fields: [kycProfileId], references: [id])

  @@map("kyc_documents")
}

model KycVerification {
  id            String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  kycProfileId  String    @map("kyc_profile_id") @db.Uuid
  provider      String    // SMILE_IDENTITY, YOUVERIFY, MANUAL
  providerRef   String?   @map("provider_ref")
  status        String
  result        Json?
  performedAt   DateTime  @default(now()) @map("performed_at")

  kycProfile    KycProfile @relation(fields: [kycProfileId], references: [id])

  @@map("kyc_verifications")
}

// ============================================================
// FINANCIAL — WALLETS & LEDGER
// ============================================================

model Wallet {
  id          String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId      String    @unique @map("user_id") @db.Uuid
  currency    String    @default("NGN")
  isActive    Boolean   @default(true) @map("is_active")
  createdAt   DateTime  @default(now()) @map("created_at")

  user        User            @relation(fields: [userId], references: [id])

  @@map("wallets")
}

model LedgerAccount {
  id          String            @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  code        String            @unique
  name        String
  type        LedgerAccountType
  currency    String            @default("NGN")
  userId      String?           @map("user_id") @db.Uuid
  isSystem    Boolean           @default(false) @map("is_system")
  isActive    Boolean           @default(true) @map("is_active")
  createdAt   DateTime          @default(now()) @map("created_at")
  updatedAt   DateTime          @updatedAt @map("updated_at")

  user        User?             @relation(fields: [userId], references: [id])
  entries     LedgerEntry[]

  @@map("ledger_accounts")
}

model LedgerTransaction {
  id              String                    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  reference       String                    @unique
  idempotencyKey  String                    @unique @map("idempotency_key")
  description     String
  currency        String                    @default("NGN")
  status          LedgerTransactionStatus   @default(PENDING)
  type            LedgerTransactionType
  sourceType      String?                   @map("source_type")
  sourceId        String?                   @map("source_id") @db.Uuid
  reversalOfId    String?                   @map("reversal_of_id") @db.Uuid
  metadata        Json?
  postedAt        DateTime?                 @map("posted_at")
  createdAt       DateTime                  @default(now()) @map("created_at")
  createdBy       String?                   @map("created_by") @db.Uuid

  reversalOf      LedgerTransaction?        @relation("Reversals", fields: [reversalOfId], references: [id])
  reversals       LedgerTransaction[]       @relation("Reversals")
  entries         LedgerEntry[]

  @@map("ledger_transactions")
}

model LedgerEntry {
  id              String              @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  transactionId   String              @map("transaction_id") @db.Uuid
  accountId       String              @map("account_id") @db.Uuid
  entryType       LedgerEntryType     @map("entry_type")
  amount          BigInt              // Always positive, in minor currency unit
  currency        String              @default("NGN")
  balanceAfter    BigInt?             @map("balance_after")
  description     String?
  createdAt       DateTime            @default(now()) @map("created_at")

  transaction     LedgerTransaction   @relation(fields: [transactionId], references: [id])
  account         LedgerAccount       @relation(fields: [accountId], references: [id])

  @@map("ledger_entries")
}

model BankAccount {
  id              String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId          String    @map("user_id") @db.Uuid
  bankName        String    @map("bank_name")
  bankCode        String    @map("bank_code")
  accountNumber   String    @map("account_number")
  accountName     String    @map("account_name")
  currency        String    @default("NGN")
  isVerified      Boolean   @default(false) @map("is_verified")
  isPrimary       Boolean   @default(false) @map("is_primary")
  isActive        Boolean   @default(true) @map("is_active")
  metadata        Json?
  createdAt       DateTime  @default(now()) @map("created_at")
  updatedAt       DateTime  @updatedAt @map("updated_at")

  user            User          @relation(fields: [userId], references: [id])
  withdrawals     Withdrawal[]

  @@unique([userId, accountNumber, bankCode])
  @@map("bank_accounts")
}

// ============================================================
// INVESTMENT PRODUCTS
// ============================================================

model InvestmentProduct {
  id                  String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  slug                String    @unique
  name                String
  description         String
  category            String
  currency            String    @default("NGN")
  minAmount           BigInt    @map("min_amount")
  maxAmount           BigInt?   @map("max_amount")
  durationDays        Int       @map("duration_days")
  returnRate          Decimal   @db.Decimal(8,4) @map("return_rate")
  returnType          String    @map("return_type")  // FIXED, VARIABLE, RANGE
  returnFrequency     String    @map("return_frequency")  // MATURITY, MONTHLY, QUARTERLY
  riskLevel           String    @map("risk_level")  // LOW, MEDIUM, HIGH
  status              String    @default("DRAFT")
  isPublic            Boolean   @default(false) @map("is_public")
  subscriptionOpenAt  DateTime? @map("subscription_open_at")
  subscriptionCloseAt DateTime? @map("subscription_close_at")
  totalSlots          Int?      @map("total_slots")
  feeRate             Decimal   @db.Decimal(6,4) @default(0) @map("fee_rate")
  metadata            Json?
  createdAt           DateTime  @default(now()) @map("created_at")
  updatedAt           DateTime  @updatedAt @map("updated_at")
  createdBy           String?   @map("created_by") @db.Uuid

  terms               InvestmentTerm[]
  documents           InvestmentProductDocument[]
  investments         Investment[]

  @@map("investment_products")
}

model InvestmentTerm {
  id          String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  productId   String    @map("product_id") @db.Uuid
  title       String
  content     String    @db.Text
  version     Int       @default(1)
  isActive    Boolean   @default(true) @map("is_active")
  createdAt   DateTime  @default(now()) @map("created_at")

  product     InvestmentProduct @relation(fields: [productId], references: [id])

  @@map("investment_terms")
}

model InvestmentProductDocument {
  id          String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  productId   String    @map("product_id") @db.Uuid
  name        String
  fileKey     String    @map("file_key")
  type        String
  createdAt   DateTime  @default(now()) @map("created_at")

  product     InvestmentProduct @relation(fields: [productId], references: [id])

  @@map("investment_product_documents")
}

// ============================================================
// INVESTMENTS
// ============================================================

model Investment {
  id              String            @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId          String            @map("user_id") @db.Uuid
  productId       String            @map("product_id") @db.Uuid
  amount          BigInt
  currency        String            @default("NGN")
  status          InvestmentStatus  @default(PENDING)
  startDate       DateTime?         @map("start_date")
  maturityDate    DateTime?         @map("maturity_date")
  returnRate      Decimal           @db.Decimal(8,4) @map("return_rate")
  expectedReturn  BigInt?           @map("expected_return")
  actualReturn    BigInt?           @map("actual_return")
  feeAmount       BigInt?           @map("fee_amount")
  reference       String            @unique
  idempotencyKey  String            @unique @map("idempotency_key")
  termsAcceptedAt DateTime?         @map("terms_accepted_at")
  metadata        Json?
  createdAt       DateTime          @default(now()) @map("created_at")
  updatedAt       DateTime          @updatedAt @map("updated_at")

  user            User              @relation(fields: [userId], references: [id])
  product         InvestmentProduct @relation(fields: [productId], references: [id])
  events          InvestmentEvent[]
  returns         InvestmentReturn[]
  maturity        InvestmentMaturity?

  @@map("investments")
}

model InvestmentEvent {
  id            String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  investmentId  String    @map("investment_id") @db.Uuid
  type          String    // CREATED, ACTIVATED, RETURN_POSTED, MATURED, CANCELLED
  description   String
  metadata      Json?
  performedBy   String?   @map("performed_by") @db.Uuid
  occurredAt    DateTime  @default(now()) @map("occurred_at")

  investment    Investment @relation(fields: [investmentId], references: [id])

  @@map("investment_events")
}

model InvestmentReturn {
  id            String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  investmentId  String    @map("investment_id") @db.Uuid
  amount        BigInt
  currency      String    @default("NGN")
  period        String?
  status        String    @default("PENDING")
  postedAt      DateTime? @map("posted_at")
  createdAt     DateTime  @default(now()) @map("created_at")

  investment    Investment @relation(fields: [investmentId], references: [id])

  @@map("investment_returns")
}

model InvestmentMaturity {
  id            String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  investmentId  String    @unique @map("investment_id") @db.Uuid
  principalAmount  BigInt @map("principal_amount")
  returnAmount  BigInt    @map("return_amount")
  totalAmount   BigInt    @map("total_amount")
  maturedAt     DateTime? @map("matured_at")
  settledAt     DateTime? @map("settled_at")
  status        String    @default("PENDING")

  investment    Investment @relation(fields: [investmentId], references: [id])

  @@map("investment_maturities")
}

// ============================================================
// PAYMENTS
// ============================================================

model Deposit {
  id              String        @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId          String        @map("user_id") @db.Uuid
  amount          BigInt
  currency        String        @default("NGN")
  status          DepositStatus @default(PENDING)
  provider        String        // PAYSTACK, FLUTTERWAVE, BANK_TRANSFER
  providerRef     String?       @map("provider_ref")
  reference       String        @unique
  idempotencyKey  String        @unique @map("idempotency_key")
  metadata        Json?
  confirmedAt     DateTime?     @map("confirmed_at")
  createdAt       DateTime      @default(now()) @map("created_at")
  updatedAt       DateTime      @updatedAt @map("updated_at")

  user            User              @relation(fields: [userId], references: [id])
  paymentAttempts PaymentAttempt[]

  @@map("deposits")
}

model Withdrawal {
  id              String            @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId          String            @map("user_id") @db.Uuid
  bankAccountId   String            @map("bank_account_id") @db.Uuid
  amount          BigInt
  fee             BigInt            @default(0)
  netAmount       BigInt            @map("net_amount")
  currency        String            @default("NGN")
  status          WithdrawalStatus  @default(PENDING)
  provider        String?
  providerRef     String?           @map("provider_ref")
  reference       String            @unique
  idempotencyKey  String            @unique @map("idempotency_key")
  rejectionReason String?           @map("rejection_reason")
  requestedAt     DateTime          @default(now()) @map("requested_at")
  processedAt     DateTime?         @map("processed_at")
  completedAt     DateTime?         @map("completed_at")
  createdAt       DateTime          @default(now()) @map("created_at")
  updatedAt       DateTime          @updatedAt @map("updated_at")

  user            User        @relation(fields: [userId], references: [id])
  bankAccount     BankAccount @relation(fields: [bankAccountId], references: [id])

  @@map("withdrawals")
}

model PaymentAttempt {
  id            String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  depositId     String?   @map("deposit_id") @db.Uuid
  provider      String
  providerRef   String?   @map("provider_ref")
  amount        BigInt
  currency      String
  status        String
  providerData  Json?     @map("provider_data")
  attemptedAt   DateTime  @default(now()) @map("attempted_at")

  deposit       Deposit?  @relation(fields: [depositId], references: [id])

  @@map("payment_attempts")
}

model PaymentWebhook {
  id            String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  provider      String
  eventId       String    @unique @map("event_id")
  eventType     String    @map("event_type")
  payload       Json
  signature     String?
  isProcessed   Boolean   @default(false) @map("is_processed")
  processedAt   DateTime? @map("processed_at")
  error         String?
  receivedAt    DateTime  @default(now()) @map("received_at")

  @@map("payment_webhooks")
}

// ============================================================
// PORTFOLIO & REPORTING
// ============================================================

model PortfolioSnapshot {
  id                String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId            String    @map("user_id") @db.Uuid
  walletBalance     BigInt    @map("wallet_balance")
  totalInvested     BigInt    @map("total_invested")
  totalReturns      BigInt    @map("total_returns")
  activeInvestments Int       @map("active_investments")
  snapshotDate      DateTime  @map("snapshot_date") @db.Date
  createdAt         DateTime  @default(now()) @map("created_at")

  @@unique([userId, snapshotDate])
  @@map("portfolio_snapshots")
}

// ============================================================
// NOTIFICATIONS
// ============================================================

model Notification {
  id          String              @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId      String              @map("user_id") @db.Uuid
  type        NotificationType
  status      NotificationStatus  @default(PENDING)
  title       String
  body        String
  data        Json?
  readAt      DateTime?           @map("read_at")
  sentAt      DateTime?           @map("sent_at")
  createdAt   DateTime            @default(now()) @map("created_at")

  user        User  @relation(fields: [userId], references: [id])

  @@map("notifications")
}

// ============================================================
// AUDIT & ADMIN
// ============================================================

model AuditLog {
  id            String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  actorId       String?   @map("actor_id") @db.Uuid
  actorEmail    String?   @map("actor_email")
  action        String
  module        String
  targetType    String?   @map("target_type")
  targetId      String?   @map("target_id")
  beforeState   Json?     @map("before_state")
  afterState    Json?     @map("after_state")
  ipAddress     String?   @map("ip_address")
  userAgent     String?   @map("user_agent")
  requestId     String?   @map("request_id")
  metadata      Json?
  createdAt     DateTime  @default(now()) @map("created_at")

  actor         User?     @relation("AuditActor", fields: [actorId], references: [id])

  @@map("audit_logs")
}

// ============================================================
// CONTENT & SETTINGS
// ============================================================

model News {
  id          String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  slug        String    @unique
  title       String
  excerpt     String?
  content     String    @db.Text
  imageKey    String?   @map("image_key")
  category    String?
  isPublished Boolean   @default(false) @map("is_published")
  publishedAt DateTime? @map("published_at")
  authorId    String?   @map("author_id") @db.Uuid
  createdAt   DateTime  @default(now()) @map("created_at")
  updatedAt   DateTime  @updatedAt @map("updated_at")

  @@map("news")
}

model Referral {
  id            String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  referrerId    String    @map("referrer_id") @db.Uuid
  referredId    String    @map("referred_id") @db.Uuid
  status        String    @default("PENDING")
  rewardAmount  BigInt?   @map("reward_amount")
  rewardedAt    DateTime? @map("rewarded_at")
  createdAt     DateTime  @default(now()) @map("created_at")

  referrer      User      @relation(fields: [referrerId], references: [id])

  @@map("referrals")
}

model PlatformSetting {
  id          String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  key         String    @unique
  value       Json
  description String?
  isPublic    Boolean   @default(false) @map("is_public")
  updatedAt   DateTime  @updatedAt @map("updated_at")
  updatedBy   String?   @map("updated_by") @db.Uuid

  @@map("platform_settings")
}
```

---

## 4. Key Indexes

```sql
-- Performance indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_status ON users(status);
CREATE INDEX idx_sessions_user_id ON sessions(user_id);
CREATE INDEX idx_sessions_refresh_token ON sessions(refresh_token);
CREATE INDEX idx_ledger_entries_account_id ON ledger_entries(account_id);
CREATE INDEX idx_ledger_entries_transaction_id ON ledger_entries(transaction_id);
CREATE INDEX idx_ledger_transactions_idempotency ON ledger_transactions(idempotency_key);
CREATE INDEX idx_investments_user_id ON investments(user_id);
CREATE INDEX idx_investments_status ON investments(status);
CREATE INDEX idx_deposits_user_id ON deposits(user_id);
CREATE INDEX idx_withdrawals_user_id ON withdrawals(user_id);
CREATE INDEX idx_audit_logs_actor ON audit_logs(actor_id);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);
CREATE INDEX idx_portfolio_snapshots_user_date ON portfolio_snapshots(user_id, snapshot_date);
```

---

## 5. Data Retention Policy

| Table | Retention | Notes |
|---|---|---|
| ledger_entries | Indefinite | Immutable financial record |
| ledger_transactions | Indefinite | Immutable financial record |
| audit_logs | 7 years | Regulatory requirement |
| payment_webhooks | 2 years | Reconciliation |
| sessions | 90 days (inactive) | Auto-purge |
| notifications | 1 year | Auto-archive |
| users (deleted) | Soft delete + 2 years | GDPR erasure on request |
