-- ============================================================================
-- PostgreSQL Financial Ledger Integrity Constraints & Immutability Triggers
-- ============================================================================

-- 1. Ensure ledger entry amounts are strictly positive
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_ledger_entries_amount_positive'
  ) THEN
    ALTER TABLE ledger_entries
      ADD CONSTRAINT chk_ledger_entries_amount_positive CHECK (amount > 0);
  END IF;
END $$;

-- 2. Prevent updates or deletes on ledger_entries (immutable audit trail)
CREATE OR REPLACE FUNCTION prevent_ledger_entry_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'ledger_entries is immutable and cannot be updated or deleted';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_ledger_entries_immutable ON ledger_entries;
CREATE TRIGGER trg_ledger_entries_immutable
  BEFORE UPDATE OR DELETE ON ledger_entries
  FOR EACH ROW
  EXECUTE FUNCTION prevent_ledger_entry_mutation();

-- 3. Prevent tampering with POSTED ledger_transactions
CREATE OR REPLACE FUNCTION prevent_posted_ledger_tx_mutation()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.status = 'POSTED' THEN
    IF TG_OP = 'DELETE' THEN
      RAISE EXCEPTION 'POSTED ledger_transactions cannot be deleted';
    END IF;
    -- Allow only transitioning status from POSTED to REVERSED when linked by a reversal
    IF NEW.reference <> OLD.reference
       OR NEW.idempotency_key <> OLD.idempotency_key
       OR NEW.currency <> OLD.currency
       OR NEW.type <> OLD.type
       OR (NEW.status <> 'POSTED' AND NEW.status <> 'REVERSED') THEN
      RAISE EXCEPTION 'POSTED ledger_transactions fields are immutable';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_ledger_tx_immutable ON ledger_transactions;
CREATE TRIGGER trg_ledger_tx_immutable
  BEFORE UPDATE OR DELETE ON ledger_transactions
  FOR EACH ROW
  EXECUTE FUNCTION prevent_posted_ledger_tx_mutation();

-- 4. Deferred check that every POSTED transaction balances (SUM(DEBIT) = SUM(CREDIT))
CREATE OR REPLACE FUNCTION verify_ledger_transaction_balanced()
RETURNS TRIGGER AS $$
DECLARE
  tx_status TEXT;
  debit_sum BIGINT;
  credit_sum BIGINT;
  entry_count INT;
  target_tx_id UUID;
BEGIN
  IF TG_TABLE_NAME = 'ledger_entries' THEN
    target_tx_id := NEW.transaction_id;
  ELSE
    target_tx_id := NEW.id;
  END IF;

  SELECT status::text INTO tx_status FROM ledger_transactions WHERE id = target_tx_id;
  IF tx_status = 'POSTED' THEN
    SELECT
      COALESCE(SUM(CASE WHEN entry_type = 'DEBIT' THEN amount ELSE 0 END), 0),
      COALESCE(SUM(CASE WHEN entry_type = 'CREDIT' THEN amount ELSE 0 END), 0),
      COUNT(*)
    INTO debit_sum, credit_sum, entry_count
    FROM ledger_entries
    WHERE transaction_id = target_tx_id;

    IF entry_count < 2 OR debit_sum <= 0 OR debit_sum <> credit_sum THEN
      RAISE EXCEPTION 'Unbalanced ledger transaction %: debits=%, credits=%, entries=%',
        target_tx_id, debit_sum, credit_sum, entry_count;
    END IF;
  END IF;

  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_verify_tx_balanced_on_tx ON ledger_transactions;
CREATE CONSTRAINT TRIGGER trg_verify_tx_balanced_on_tx
  AFTER INSERT OR UPDATE ON ledger_transactions
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW
  EXECUTE FUNCTION verify_ledger_transaction_balanced();

DROP TRIGGER IF EXISTS trg_verify_tx_balanced_on_entry ON ledger_entries;
CREATE CONSTRAINT TRIGGER trg_verify_tx_balanced_on_entry
  AFTER INSERT ON ledger_entries
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW
  EXECUTE FUNCTION verify_ledger_transaction_balanced();

