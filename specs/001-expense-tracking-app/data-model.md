# Data Model: Automated Expense Tracking Application

**Feature**: 001-expense-tracking-app
**Date**: 2026-01-20

## Entity Relationship Diagram

```
┌─────────────────┐       ┌─────────────────────┐       ┌─────────────────────┐
│   auth.users    │       │      receipts       │       │  bank_transactions  │
├─────────────────┤       ├─────────────────────┤       ├─────────────────────┤
│ id (PK)         │◄──────│ user_id (FK)        │       │ user_id (FK)────────┼──►│
│ email           │       │ id (PK)             │◄──────│ matched_receipt_id  │   │
│ ...             │       │ matched_txn_id──────┼──────►│ id (PK)             │   │
└─────────────────┘       │ ...                 │       │ ...                 │   │
                          └─────────────────────┘       └─────────────────────┘   │
                                                                                   │
                                                        ┌─────────────────────┐   │
                                                        │   auth.users        │◄──┘
                                                        └─────────────────────┘
```

## Entities

### 1. Receipt

Represents an uploaded expense document with AI-extracted financial data.

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | UUID | PK, default gen_random_uuid() | Unique identifier |
| user_id | UUID | FK → auth.users.id, NOT NULL | Owner of the receipt |
| invoice_date | DATE | NULL | Date on the receipt |
| processed_date | TIMESTAMP | NULL | When AI extraction completed |
| status | ENUM | NOT NULL, default 'pending' | pending, processed, failed |
| receipt_id | TEXT | NULL | Receipt/invoice number if present |
| vendor | TEXT | NULL | Merchant/vendor name |
| category | TEXT | NULL | Expense category (e.g., Office Supplies, Travel) |
| expense_type | TEXT | NULL | Type of expense (e.g., Business, Personal) |
| description | TEXT | NULL | Item description or summary |
| subtotal | DECIMAL(12,2) | NULL | Amount before tax |
| total_tax | DECIMAL(12,2) | NULL | Total tax amount |
| gst_hst | DECIMAL(12,2) | NULL | GST/HST amount (Canadian tax) |
| pst | DECIMAL(12,2) | NULL | PST amount (Canadian provincial tax) |
| total_amount | DECIMAL(12,2) | NULL | Final total including tax |
| payment_method | TEXT | NULL | e.g., "Visa ending in 1234" |
| card_last4 | TEXT | NULL | Last 4 digits of payment card |
| location | TEXT | NULL | Store/vendor location |
| notes | TEXT | NULL | User notes |
| source_file_url | TEXT | NOT NULL | Storage path to original file |
| extraction_confidence | DECIMAL(3,2) | NULL | AI confidence score (0.00-1.00) |
| matched_transaction_id | UUID | FK → bank_transactions.id, NULL | Linked bank transaction |
| created_at | TIMESTAMP | NOT NULL, default now() | Record creation time |
| updated_at | TIMESTAMP | NOT NULL, default now() | Last modification time |

**Indexes**:
- `idx_receipts_user_id` on (user_id) - RLS performance
- `idx_receipts_user_date` on (user_id, invoice_date) - Date filtering
- `idx_receipts_status` on (user_id, status) - Status filtering
- `idx_receipts_matching` on (user_id, total_amount, invoice_date) - Matching algorithm

**Validation Rules**:
- `total_amount` MUST be >= 0 when not null
- `subtotal` MUST be >= 0 when not null
- `total_tax` = `gst_hst` + `pst` (enforced at application level)
- `status` transitions: pending → processed | failed
- `extraction_confidence` MUST be between 0.00 and 1.00

---

### 2. Bank Transaction

Represents a single financial transaction from a bank statement.

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | UUID | PK, default gen_random_uuid() | Unique identifier |
| user_id | UUID | FK → auth.users.id, NOT NULL | Owner of the transaction |
| transaction_date | DATE | NOT NULL | Date of transaction |
| description | TEXT | NOT NULL | Transaction description |
| amount | DECIMAL(12,2) | NOT NULL | Transaction amount (negative for debits) |
| category | TEXT | NULL | Auto-detected or user-assigned category |
| notes | TEXT | NULL | User notes |
| source_file_url | TEXT | NOT NULL | Storage path to source statement |
| card_last4 | TEXT | NULL | Card last 4 digits if available |
| matched_receipt_id | UUID | FK → receipts.id, NULL | Linked receipt |
| match_confidence | DECIMAL(3,2) | NULL | Matching confidence (0.00-1.00) |
| is_manual_match | BOOLEAN | NOT NULL, default false | Whether match was manual override |
| created_at | TIMESTAMP | NOT NULL, default now() | Record creation time |
| updated_at | TIMESTAMP | NOT NULL, default now() | Last modification time |

**Indexes**:
- `idx_transactions_user_id` on (user_id) - RLS performance
- `idx_transactions_user_date` on (user_id, transaction_date) - Date filtering
- `idx_transactions_matching` on (user_id, amount, transaction_date) - Matching algorithm

**Validation Rules**:
- `amount` can be positive (credit) or negative (debit)
- `match_confidence` MUST be between 0.00 and 1.00 when not null
- One-to-one relationship: if `matched_receipt_id` is set, corresponding receipt's `matched_transaction_id` must point back

---

### 3. Processing Status (Enum)

```sql
CREATE TYPE processing_status AS ENUM ('pending', 'processed', 'failed');
```

**State Transitions**:
- `pending` → `processed`: AI extraction successful
- `pending` → `failed`: AI extraction failed or file unreadable
- `failed` → `pending`: User triggers retry

---

## Storage Structure

### Supabase Storage Buckets

**Bucket: `receipts`**
```
receipts/
└── {user_id}/
    └── {year}/
        └── {month}/
            └── {uuid}_{original_filename}
```

**Bucket: `statements`**
```
statements/
└── {user_id}/
    └── {year}/
        └── {month}/
            └── {uuid}_{original_filename}
```

**RLS Policies**:
```sql
-- Users can only upload to their own folder
CREATE POLICY "Users upload own receipts"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'receipts' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

-- Users can only read their own files
CREATE POLICY "Users read own receipts"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'receipts' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

-- Users can delete their own files
CREATE POLICY "Users delete own receipts"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'receipts' AND
  (storage.foldername(name))[1] = auth.uid()::text
);
```

---

## Database Migrations

### Migration 001: Create Receipts Table

```sql
-- Create processing status enum
CREATE TYPE processing_status AS ENUM ('pending', 'processed', 'failed');

-- Create receipts table
CREATE TABLE receipts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  invoice_date DATE,
  processed_date TIMESTAMPTZ,
  status processing_status NOT NULL DEFAULT 'pending',
  receipt_id TEXT,
  vendor TEXT,
  category TEXT,
  expense_type TEXT,
  description TEXT,
  subtotal DECIMAL(12,2) CHECK (subtotal >= 0),
  total_tax DECIMAL(12,2) CHECK (total_tax >= 0),
  gst_hst DECIMAL(12,2) CHECK (gst_hst >= 0),
  pst DECIMAL(12,2) CHECK (pst >= 0),
  total_amount DECIMAL(12,2) CHECK (total_amount >= 0),
  payment_method TEXT,
  card_last4 TEXT,
  location TEXT,
  notes TEXT,
  source_file_url TEXT NOT NULL,
  extraction_confidence DECIMAL(3,2) CHECK (extraction_confidence >= 0 AND extraction_confidence <= 1),
  matched_transaction_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create indexes
CREATE INDEX idx_receipts_user_id ON receipts(user_id);
CREATE INDEX idx_receipts_user_date ON receipts(user_id, invoice_date);
CREATE INDEX idx_receipts_status ON receipts(user_id, status);
CREATE INDEX idx_receipts_matching ON receipts(user_id, total_amount, invoice_date);

-- Enable RLS
ALTER TABLE receipts ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Users can view own receipts"
ON receipts FOR SELECT
TO authenticated
USING (user_id = (SELECT auth.uid()));

CREATE POLICY "Users can create own receipts"
ON receipts FOR INSERT
TO authenticated
WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "Users can update own receipts"
ON receipts FOR UPDATE
TO authenticated
USING (user_id = (SELECT auth.uid()))
WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "Users can delete own receipts"
ON receipts FOR DELETE
TO authenticated
USING (user_id = (SELECT auth.uid()));

-- Updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER receipts_updated_at
BEFORE UPDATE ON receipts
FOR EACH ROW EXECUTE FUNCTION update_updated_at();
```

### Migration 002: Create Bank Transactions Table

```sql
-- Create bank_transactions table
CREATE TABLE bank_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  transaction_date DATE NOT NULL,
  description TEXT NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  category TEXT,
  notes TEXT,
  source_file_url TEXT NOT NULL,
  card_last4 TEXT,
  matched_receipt_id UUID REFERENCES receipts(id) ON DELETE SET NULL,
  match_confidence DECIMAL(3,2) CHECK (match_confidence >= 0 AND match_confidence <= 1),
  is_manual_match BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create indexes
CREATE INDEX idx_transactions_user_id ON bank_transactions(user_id);
CREATE INDEX idx_transactions_user_date ON bank_transactions(user_id, transaction_date);
CREATE INDEX idx_transactions_matching ON bank_transactions(user_id, amount, transaction_date);

-- Enable RLS
ALTER TABLE bank_transactions ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Users can view own transactions"
ON bank_transactions FOR SELECT
TO authenticated
USING (user_id = (SELECT auth.uid()));

CREATE POLICY "Users can create own transactions"
ON bank_transactions FOR INSERT
TO authenticated
WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "Users can update own transactions"
ON bank_transactions FOR UPDATE
TO authenticated
USING (user_id = (SELECT auth.uid()))
WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "Users can delete own transactions"
ON bank_transactions FOR DELETE
TO authenticated
USING (user_id = (SELECT auth.uid()));

-- Updated_at trigger
CREATE TRIGGER bank_transactions_updated_at
BEFORE UPDATE ON bank_transactions
FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Add foreign key from receipts to bank_transactions
ALTER TABLE receipts
ADD CONSTRAINT fk_receipts_matched_transaction
FOREIGN KEY (matched_transaction_id) REFERENCES bank_transactions(id) ON DELETE SET NULL;
```

### Migration 003: Create Storage Buckets

```sql
-- Create storage buckets (run via Supabase dashboard or CLI)
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('receipts', 'receipts', false),
  ('statements', 'statements', false);
```

---

## Matching Algorithm

### Rules

1. **Amount Match**: Transaction amount must exactly match receipt total_amount (absolute value)
2. **Date Window**: Transaction date must be within ±3 days of receipt invoice_date
3. **One-to-One**: Each transaction can match at most one receipt and vice versa
4. **Confidence Score**: Based on date proximity (closer = higher confidence)

### Confidence Calculation

```typescript
function calculateMatchConfidence(
  transactionDate: Date,
  receiptDate: Date
): number {
  const daysDiff = Math.abs(differenceInDays(transactionDate, receiptDate));

  if (daysDiff === 0) return 1.0;
  if (daysDiff === 1) return 0.9;
  if (daysDiff === 2) return 0.8;
  if (daysDiff === 3) return 0.7;

  return 0; // Outside window, no match
}
```

### Matching Query

```sql
-- Find potential matches for a receipt
SELECT
  t.id,
  t.transaction_date,
  t.description,
  t.amount,
  CASE
    WHEN ABS(t.transaction_date - r.invoice_date) = 0 THEN 1.0
    WHEN ABS(t.transaction_date - r.invoice_date) = 1 THEN 0.9
    WHEN ABS(t.transaction_date - r.invoice_date) = 2 THEN 0.8
    WHEN ABS(t.transaction_date - r.invoice_date) = 3 THEN 0.7
  END as confidence
FROM bank_transactions t
CROSS JOIN receipts r
WHERE t.user_id = $1
  AND r.id = $2
  AND ABS(t.amount) = r.total_amount
  AND ABS(t.transaction_date - r.invoice_date) <= 3
  AND t.matched_receipt_id IS NULL
  AND r.matched_transaction_id IS NULL
ORDER BY confidence DESC
LIMIT 1;
```
