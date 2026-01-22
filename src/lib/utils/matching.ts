import { differenceInDays, parseISO } from "date-fns";
import type { Tables } from "@/types/database";

export type Receipt = Tables<"receipts">;
export type BankTransaction = Tables<"bank_transactions">;

export interface MatchCandidate {
  transaction: BankTransaction;
  receipt: Receipt;
  confidence: number;
}

export interface MatchResult {
  transactionId: string;
  receiptId: string;
  confidence: number;
}

/**
 * Calculate match confidence based on date proximity.
 * Returns a value between 0 and 1, where 1 is a perfect match (same day).
 */
export function calculateMatchConfidence(
  transactionDate: Date | string,
  receiptDate: Date | string
): number {
  const txnDate =
    typeof transactionDate === "string"
      ? parseISO(transactionDate)
      : transactionDate;
  const rcptDate =
    typeof receiptDate === "string" ? parseISO(receiptDate) : receiptDate;

  const daysDiff = Math.abs(differenceInDays(txnDate, rcptDate));

  if (daysDiff === 0) return 1.0;
  if (daysDiff === 1) return 0.9;
  if (daysDiff === 2) return 0.8;
  if (daysDiff === 3) return 0.7;

  return 0; // Outside the 3-day window, no match
}

/**
 * Check if a transaction amount matches a receipt total amount.
 * Uses absolute value comparison since transactions can be negative (debits).
 */
export function amountsMatch(
  transactionAmount: number,
  receiptAmount: number | null
): boolean {
  if (receiptAmount === null) return false;
  // Compare absolute values with small tolerance for floating point
  return Math.abs(Math.abs(transactionAmount) - receiptAmount) < 0.01;
}

/**
 * Check if card last 4 digits match (if both are available).
 * Returns true if either is null (not a disqualifying factor).
 */
export function cardLast4Matches(
  transactionCard: string | null,
  receiptCard: string | null
): boolean {
  if (!transactionCard || !receiptCard) return true;
  return transactionCard === receiptCard;
}

/**
 * Find potential matches for a single receipt from a list of transactions.
 */
export function findMatchesForReceipt(
  receipt: Receipt,
  transactions: BankTransaction[]
): MatchCandidate[] {
  if (!receipt.invoice_date || receipt.total_amount === null) {
    return [];
  }

  const candidates: MatchCandidate[] = [];

  for (const transaction of transactions) {
    // Skip already matched transactions
    if (transaction.matched_receipt_id) continue;

    // Check amount match
    if (!amountsMatch(transaction.amount, receipt.total_amount)) continue;

    // Calculate confidence based on date
    const confidence = calculateMatchConfidence(
      transaction.transaction_date,
      receipt.invoice_date
    );

    // Only consider matches within the date window
    if (confidence === 0) continue;

    // Boost confidence if card numbers match
    let finalConfidence = confidence;
    if (
      transaction.card_last4 &&
      receipt.card_last4 &&
      transaction.card_last4 === receipt.card_last4
    ) {
      finalConfidence = Math.min(1.0, confidence + 0.05);
    }

    candidates.push({
      transaction,
      receipt,
      confidence: finalConfidence,
    });
  }

  // Sort by confidence (highest first)
  return candidates.sort((a, b) => b.confidence - a.confidence);
}

/**
 * Find potential matches for a single transaction from a list of receipts.
 */
export function findMatchesForTransaction(
  transaction: BankTransaction,
  receipts: Receipt[]
): MatchCandidate[] {
  // Skip already matched transactions
  if (transaction.matched_receipt_id) return [];

  const candidates: MatchCandidate[] = [];

  for (const receipt of receipts) {
    // Skip already matched receipts
    if (receipt.matched_transaction_id) continue;

    // Skip receipts without required data
    if (!receipt.invoice_date || receipt.total_amount === null) continue;

    // Check amount match
    if (!amountsMatch(transaction.amount, receipt.total_amount)) continue;

    // Calculate confidence based on date
    const confidence = calculateMatchConfidence(
      transaction.transaction_date,
      receipt.invoice_date
    );

    // Only consider matches within the date window
    if (confidence === 0) continue;

    // Boost confidence if card numbers match
    let finalConfidence = confidence;
    if (
      transaction.card_last4 &&
      receipt.card_last4 &&
      transaction.card_last4 === receipt.card_last4
    ) {
      finalConfidence = Math.min(1.0, confidence + 0.05);
    }

    candidates.push({
      transaction,
      receipt,
      confidence: finalConfidence,
    });
  }

  // Sort by confidence (highest first)
  return candidates.sort((a, b) => b.confidence - a.confidence);
}

/**
 * Run auto-matching algorithm on unmatched receipts and transactions.
 * Returns the best unique matches (each item can only be matched once).
 */
export function runAutoMatching(
  receipts: Receipt[],
  transactions: BankTransaction[]
): MatchResult[] {
  const unmatchedReceipts = receipts.filter((r) => !r.matched_transaction_id);
  const unmatchedTransactions = transactions.filter(
    (t) => !t.matched_receipt_id
  );

  // Collect all potential matches
  const allCandidates: MatchCandidate[] = [];

  for (const receipt of unmatchedReceipts) {
    const matches = findMatchesForReceipt(receipt, unmatchedTransactions);
    allCandidates.push(...matches);
  }

  // Sort all candidates by confidence (highest first)
  allCandidates.sort((a, b) => b.confidence - a.confidence);

  // Greedily select best matches (each item can only be matched once)
  const matchedReceiptIds = new Set<string>();
  const matchedTransactionIds = new Set<string>();
  const results: MatchResult[] = [];

  for (const candidate of allCandidates) {
    if (
      matchedReceiptIds.has(candidate.receipt.id) ||
      matchedTransactionIds.has(candidate.transaction.id)
    ) {
      continue;
    }

    results.push({
      transactionId: candidate.transaction.id,
      receiptId: candidate.receipt.id,
      confidence: candidate.confidence,
    });

    matchedReceiptIds.add(candidate.receipt.id);
    matchedTransactionIds.add(candidate.transaction.id);
  }

  return results;
}

/**
 * Get match status for display purposes.
 */
export type MatchStatus = "matched" | "unmatched" | "suggested";

export function getReceiptMatchStatus(receipt: Receipt): MatchStatus {
  if (receipt.matched_transaction_id) return "matched";
  return "unmatched";
}

export function getTransactionMatchStatus(
  transaction: BankTransaction
): MatchStatus {
  if (transaction.matched_receipt_id) return "matched";
  return "unmatched";
}

/**
 * Calculate reconciliation summary statistics.
 */
export interface ReconciliationSummary {
  totalReceipts: number;
  matchedReceipts: number;
  unmatchedReceipts: number;
  totalTransactions: number;
  matchedTransactions: number;
  unmatchedTransactions: number;
  matchedAmount: number;
  unmatchedReceiptAmount: number;
  unmatchedTransactionAmount: number;
}

export function calculateReconciliationSummary(
  receipts: Receipt[],
  transactions: BankTransaction[]
): ReconciliationSummary {
  const matchedReceipts = receipts.filter((r) => r.matched_transaction_id);
  const unmatchedReceipts = receipts.filter((r) => !r.matched_transaction_id);
  const matchedTransactions = transactions.filter(
    (t) => t.matched_receipt_id
  );
  const unmatchedTransactions = transactions.filter(
    (t) => !t.matched_receipt_id
  );

  const matchedAmount = matchedReceipts.reduce(
    (sum, r) => sum + (r.total_amount || 0),
    0
  );
  const unmatchedReceiptAmount = unmatchedReceipts.reduce(
    (sum, r) => sum + (r.total_amount || 0),
    0
  );
  const unmatchedTransactionAmount = unmatchedTransactions.reduce(
    (sum, t) => sum + Math.abs(t.amount),
    0
  );

  return {
    totalReceipts: receipts.length,
    matchedReceipts: matchedReceipts.length,
    unmatchedReceipts: unmatchedReceipts.length,
    totalTransactions: transactions.length,
    matchedTransactions: matchedTransactions.length,
    unmatchedTransactions: unmatchedTransactions.length,
    matchedAmount,
    unmatchedReceiptAmount,
    unmatchedTransactionAmount,
  };
}
