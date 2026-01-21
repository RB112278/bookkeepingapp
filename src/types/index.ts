// Type definitions for BookKeepingApp
// This file exports all shared types

export type { Database } from './database';

// Receipt types
export interface Receipt {
  id: string;
  user_id: string;
  file_url: string;
  original_filename: string;
  file_type: 'pdf' | 'image';
  status: 'pending' | 'processing' | 'completed' | 'failed';
  invoice_date: string | null;
  vendor: string | null;
  total_amount: number | null;
  tax_amount: number | null;
  subtotal_amount: number | null;
  category: string | null;
  payment_method: string | null;
  currency: string;
  line_items: LineItem[] | null;
  raw_extracted_text: string | null;
  extraction_confidence: number | null;
  matched_transaction_id: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface LineItem {
  description: string;
  quantity?: number;
  unit_price?: number;
  total?: number;
}

// Transaction types
export interface BankTransaction {
  id: string;
  user_id: string;
  transaction_date: string;
  description: string;
  amount: number;
  category: string | null;
  notes: string | null;
  source_file_url: string;
  card_last4: string | null;
  matched_receipt_id: string | null;
  match_confidence: number | null;
  is_manual_match: boolean;
  created_at: string;
  updated_at: string;
}

// Reconciliation types
export type ReconciliationItemType = 'matched_pair' | 'unmatched_transaction' | 'unmatched_receipt';

export interface ReconciliationItem {
  type: ReconciliationItemType;
  transaction: BankTransaction | null;
  receipt: Receipt | null;
  match_confidence: number | null;
  is_manual_match: boolean | null;
  effective_date: string;
}

export interface ReconciliationSummary {
  total_transactions: number;
  total_receipts: number;
  matched_count: number;
  unmatched_transactions: number;
  unmatched_receipts: number;
  match_rate: number;
  total_matched_amount: number;
  total_unmatched_amount: number;
}
