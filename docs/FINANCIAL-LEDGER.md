# INVESTCORE — Financial Ledger Architecture

> **Version:** 0.1.0 | **Last Updated:** 2026-08-10

---

## 1. Core Principle: Double-Entry Bookkeeping

Every financial movement in INVESTCORE is recorded using **double-entry bookkeeping**. Every debit must have a corresponding credit. The sum of all ledger entries must always equal zero.

**NEVER:**
```typescript
// ❌ NEVER DO THIS
user.balance += depositAmount
await userRepo.save(user)
```

**ALWAYS:**
```typescript
// ✅ CORRECT APPROACH
await ledgerService.recordDeposit({
  idempotencyKey,
  amount,
  currency,
  debitAccountId: PLATFORM_CASH_ACCOUNT,
  creditAccountId: investorWalletAccountId,
  reference,
  metadata,
})
```

---

## 2. Monetary Values

- **Storage:** All amounts stored as **integers in the smallest currency unit** (e.g., kobo for NGN, cents for USD)
- **Database type:** PostgreSQL `BIGINT` — never `FLOAT` or `DOUBLE PRECISION`
- **Display:** Division by 100 only at the presentation layer
- **Arithmetic:** Integer arithmetic only in business logic

---

## 3. Ledger Account Types

```
PLATFORM_ACCOUNTS:
  PLATFORM_CASH           — Money received from payment providers
  PLATFORM_REVENUE        — Platform fees and charges
  PLATFORM_FLOAT          — Operational float
  PLATFORM_SUSPENSE       — Temporary holding during processing
  WITHDRAWAL_CLEARING     — Funds reserved for pending withdrawals
  INVESTMENT_POOL         — Capital deployed in investment products

INVESTOR_ACCOUNTS:
  INVESTOR_WALLET         — Investor's available balance
  INVESTOR_RESERVED       — Funds reserved/locked in investments
  INVESTOR_RETURNS        — Accumulated investment returns

SYSTEM_ACCOUNTS:
  FEE_RECEIVABLE          — Accrued fees owed to platform
  REFUND_PAYABLE          — Refunds owed to investors
```

---

## 4. Transaction Examples

### 4.1 Deposit

```
SCENARIO: Investor deposits ₦50,000

JOURNAL ENTRY:
  Debit:  PLATFORM_CASH           +50,000 (asset increased)
  Credit: INVESTOR_WALLET          +50,000 (liability increased)

DESCRIPTION: Platform received ₦50,000 cash; owes investor ₦50,000
```

### 4.2 Investment

```
SCENARIO: Investor invests ₦30,000 into Product A

JOURNAL ENTRY:
  Debit:  INVESTOR_WALLET         +30,000 (investor wallet decreases)
  Credit: INVESTOR_RESERVED       +30,000 (funds locked in investment)

SECOND ENTRY (capital deployment):
  Debit:  INVESTOR_RESERVED       +30,000
  Credit: INVESTMENT_POOL         +30,000

DESCRIPTION: Investor capital deployed to investment pool
```

### 4.3 Investment Return

```
SCENARIO: Investment matures, ₦5,000 return credited

JOURNAL ENTRY:
  Debit:  INVESTMENT_POOL         +5,000
  Credit: INVESTOR_WALLET         +5,000

DESCRIPTION: Return credited to investor available balance
```

### 4.4 Withdrawal

```
SCENARIO: Investor withdraws ₦20,000

STEP 1 — Reserve:
  Debit:  INVESTOR_WALLET         +20,000
  Credit: WITHDRAWAL_CLEARING     +20,000

STEP 2 — Settlement (after payment provider confirms):
  Debit:  WITHDRAWAL_CLEARING     +20,000
  Credit: PLATFORM_CASH           +20,000

DESCRIPTION: Funds reserved, then platform cash reduced upon settlement
```

### 4.5 Platform Fee

```
SCENARIO: 1% fee on ₦30,000 investment = ₦300

JOURNAL ENTRY:
  Debit:  INVESTOR_WALLET         +300
  Credit: PLATFORM_REVENUE        +300

DESCRIPTION: Fee charged against investor balance
```

### 4.6 Reversal

```
SCENARIO: Failed withdrawal — reverse reservation

JOURNAL ENTRY:
  Debit:  WITHDRAWAL_CLEARING     +20,000  (reverse credit)
  Credit: INVESTOR_WALLET         +20,000  (restore to investor)

LINKS TO: original_transaction_id for audit trail
```

---

## 5. Database Schema

### ledger_accounts

```sql
CREATE TABLE ledger_accounts (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code          VARCHAR(50) UNIQUE NOT NULL,   -- e.g. 'INVESTOR_WALLET'
  name          VARCHAR(200) NOT NULL,
  type          ledger_account_type NOT NULL,  -- ASSET, LIABILITY, EQUITY, REVENUE, EXPENSE
  currency      CHAR(3) NOT NULL DEFAULT 'NGN',
  user_id       UUID REFERENCES users(id),     -- NULL for platform accounts
  is_system     BOOLEAN DEFAULT FALSE,
  is_active     BOOLEAN DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### ledger_transactions

```sql
CREATE TABLE ledger_transactions (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference         VARCHAR(100) UNIQUE NOT NULL,
  idempotency_key   VARCHAR(200) UNIQUE NOT NULL,
  description       TEXT NOT NULL,
  currency          CHAR(3) NOT NULL DEFAULT 'NGN',
  status            ledger_transaction_status NOT NULL DEFAULT 'PENDING',
  type              ledger_transaction_type NOT NULL,
  source_type       VARCHAR(50),   -- 'DEPOSIT', 'INVESTMENT', 'WITHDRAWAL', etc.
  source_id         UUID,          -- FK to deposits/investments/withdrawals
  reversal_of_id    UUID REFERENCES ledger_transactions(id),
  metadata          JSONB,
  posted_at         TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by        UUID REFERENCES users(id)
);
```

### ledger_entries

```sql
CREATE TABLE ledger_entries (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id        UUID NOT NULL REFERENCES ledger_transactions(id),
  account_id            UUID NOT NULL REFERENCES ledger_accounts(id),
  entry_type            ledger_entry_type NOT NULL,  -- DEBIT, CREDIT
  amount                BIGINT NOT NULL CHECK (amount > 0),
  currency              CHAR(3) NOT NULL DEFAULT 'NGN',
  balance_after         BIGINT,    -- Snapshot of account balance after entry
  description           TEXT,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Every transaction MUST have balanced entries:
-- SUM(debits) = SUM(credits) for each transaction
```

---

## 6. Balance Derivation

Balances are **never stored** as a mutable field. They are derived:

```sql
-- Current balance of a ledger account
SELECT
  SUM(CASE WHEN entry_type = 'CREDIT' THEN amount ELSE 0 END) -
  SUM(CASE WHEN entry_type = 'DEBIT' THEN amount ELSE 0 END) AS balance
FROM ledger_entries le
JOIN ledger_transactions lt ON lt.id = le.transaction_id
WHERE le.account_id = $accountId
  AND lt.status = 'POSTED';
```

For performance, **balance snapshots** (`portfolio_snapshots`) are maintained periodically and used as a starting point for incremental calculations.

---

## 7. Idempotency

Every ledger transaction requires an `idempotency_key`:

```typescript
// Key construction examples:
`deposit:${depositId}:initial`
`deposit:${depositId}:fee`
`investment:${investmentId}:creation`
`withdrawal:${withdrawalId}:reservation`
`withdrawal:${withdrawalId}:settlement`
`withdrawal:${withdrawalId}:reversal`
`return:${returnId}:posting`
```

Before creating a ledger transaction:
1. Check Redis for idempotency key (fast path)
2. Check database for existing transaction with same key
3. If found: return existing result
4. If not: proceed with transaction, store key

---

## 8. Reconciliation

The reconciliation process verifies that:
1. Total of all INVESTOR_WALLET accounts = Total uninvested investor funds
2. Total of all INVESTOR_RESERVED accounts = Total active investment principals
3. PLATFORM_CASH balance matches payment provider settlement records
4. WITHDRAWAL_CLEARING is zero (all withdrawals either completed or reversed)
5. All ledger transactions are balanced (debit sum = credit sum per transaction)

---

## 9. Financial Operations Service API

```typescript
interface LedgerService {
  // Core operations
  postTransaction(dto: PostTransactionDto): Promise<LedgerTransaction>
  reverseTransaction(txnId: string, reason: string): Promise<LedgerTransaction>
  getAccountBalance(accountId: string): Promise<Money>
  getAccountStatement(accountId: string, from: Date, to: Date): Promise<LedgerEntry[]>

  // High-level operations (compose multiple entries)
  recordDeposit(dto: RecordDepositDto): Promise<LedgerTransaction>
  reserveForWithdrawal(dto: ReserveWithdrawalDto): Promise<LedgerTransaction>
  settleWithdrawal(withdrawalId: string): Promise<LedgerTransaction>
  reverseWithdrawalReservation(withdrawalId: string): Promise<LedgerTransaction>
  recordInvestment(dto: RecordInvestmentDto): Promise<LedgerTransaction>
  postInvestmentReturn(dto: PostReturnDto): Promise<LedgerTransaction>
  chargeFee(dto: ChargeFeeDto): Promise<LedgerTransaction>

  // Reconciliation
  reconcileAccount(accountId: string): Promise<ReconciliationResult>
  verifyLedgerBalance(): Promise<BalanceVerificationResult>
}
```

---

## 10. Important Rules

1. **No financial operation outside a PostgreSQL transaction** — use Prisma `$transaction()`
2. **No floating point** — all amounts as `BIGINT` in minor units
3. **No client-side balance calculation** — balances always derived from server
4. **No direct balance mutations** — always use ledger service
5. **Every transaction must balance** — enforced by application + DB check constraint
6. **Idempotency is mandatory** — every operation has a unique key
7. **Audit trail is immutable** — ledger entries are never updated or deleted
8. **Reversals create new entries** — never modify existing ledger entries
