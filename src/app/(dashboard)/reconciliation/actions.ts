'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import {
  runAutoMatching,
  calculateReconciliationSummary,
  type Receipt,
  type BankTransaction,
  type MatchResult,
} from '@/lib/utils/matching';

/**
 * Fetch all receipts and transactions for reconciliation
 */
export async function getReconciliationData() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: 'Not authenticated' };
  }

  // Fetch receipts
  const { data: receipts, error: receiptsError } = await supabase
    .from('receipts')
    .select('*')
    .eq('user_id', user.id)
    .eq('status', 'processed')
    .order('invoice_date', { ascending: false });

  if (receiptsError) {
    console.error('Error fetching receipts:', receiptsError);
    return { error: 'Failed to fetch receipts' };
  }

  // Fetch transactions
  const { data: transactions, error: transactionsError } = await supabase
    .from('bank_transactions')
    .select('*')
    .eq('user_id', user.id)
    .order('transaction_date', { ascending: false });

  if (transactionsError) {
    console.error('Error fetching transactions:', transactionsError);
    return { error: 'Failed to fetch transactions' };
  }

  // Calculate summary statistics
  const summary = calculateReconciliationSummary(
    receipts as Receipt[],
    transactions as BankTransaction[]
  );

  return {
    success: true,
    receipts: receipts as Receipt[],
    transactions: transactions as BankTransaction[],
    summary,
  };
}

/**
 * Run automatic matching on all unmatched receipts and transactions
 */
export async function runMatching() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: 'Not authenticated' };
  }

  // Fetch unmatched receipts
  const { data: receipts, error: receiptsError } = await supabase
    .from('receipts')
    .select('*')
    .eq('user_id', user.id)
    .eq('status', 'processed')
    .is('matched_transaction_id', null);

  if (receiptsError) {
    console.error('Error fetching receipts:', receiptsError);
    return { error: 'Failed to fetch receipts' };
  }

  // Fetch unmatched transactions
  const { data: transactions, error: transactionsError } = await supabase
    .from('bank_transactions')
    .select('*')
    .eq('user_id', user.id)
    .is('matched_receipt_id', null);

  if (transactionsError) {
    console.error('Error fetching transactions:', transactionsError);
    return { error: 'Failed to fetch transactions' };
  }

  // Run matching algorithm
  const matches = runAutoMatching(
    receipts as Receipt[],
    transactions as BankTransaction[]
  );

  if (matches.length === 0) {
    return { success: true, matchCount: 0 };
  }

  // Apply matches in the database
  const matchErrors: string[] = [];
  let successCount = 0;

  for (const match of matches) {
    const result = await applyMatch(
      supabase,
      user.id,
      match.transactionId,
      match.receiptId,
      match.confidence
    );

    if (result.error) {
      matchErrors.push(result.error);
    } else {
      successCount++;
    }
  }

  revalidatePath('/reconciliation');

  if (matchErrors.length > 0) {
    console.error('Match errors:', matchErrors);
    return {
      success: true,
      matchCount: successCount,
      errors: matchErrors,
    };
  }

  return { success: true, matchCount: successCount };
}

/**
 * Manually match a transaction to a receipt
 */
export async function manualMatch(
  transactionId: string,
  receiptId: string
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: 'Not authenticated' };
  }

  // Verify both items belong to the user
  const { data: transaction, error: txError } = await supabase
    .from('bank_transactions')
    .select('id, user_id, matched_receipt_id')
    .eq('id', transactionId)
    .eq('user_id', user.id)
    .single();

  if (txError || !transaction) {
    return { error: 'Transaction not found' };
  }

  if (transaction.matched_receipt_id) {
    return { error: 'Transaction is already matched' };
  }

  const { data: receipt, error: rcptError } = await supabase
    .from('receipts')
    .select('id, user_id, matched_transaction_id')
    .eq('id', receiptId)
    .eq('user_id', user.id)
    .single();

  if (rcptError || !receipt) {
    return { error: 'Receipt not found' };
  }

  if (receipt.matched_transaction_id) {
    return { error: 'Receipt is already matched' };
  }

  // Apply the match with confidence 1.0 and manual flag
  const result = await applyMatch(
    supabase,
    user.id,
    transactionId,
    receiptId,
    1.0,
    true
  );

  if (result.error) {
    return { error: result.error };
  }

  revalidatePath('/reconciliation');
  return { success: true };
}

/**
 * Unmatch a transaction from its receipt
 */
export async function unmatch(
  transactionId: string,
  receiptId: string
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: 'Not authenticated' };
  }

  // Update transaction to remove match
  const { error: txError } = await supabase
    .from('bank_transactions')
    .update({
      matched_receipt_id: null,
      match_confidence: null,
      is_manual_match: false,
    })
    .eq('id', transactionId)
    .eq('user_id', user.id);

  if (txError) {
    console.error('Error unmatching transaction:', txError);
    return { error: 'Failed to unmatch transaction' };
  }

  // Update receipt to remove match
  const { error: rcptError } = await supabase
    .from('receipts')
    .update({
      matched_transaction_id: null,
    })
    .eq('id', receiptId)
    .eq('user_id', user.id);

  if (rcptError) {
    console.error('Error unmatching receipt:', rcptError);
    return { error: 'Failed to unmatch receipt' };
  }

  revalidatePath('/reconciliation');
  return { success: true };
}

/**
 * Helper to apply a match between transaction and receipt
 */
async function applyMatch(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  transactionId: string,
  receiptId: string,
  confidence: number,
  isManual = false
) {
  // Update transaction with match
  const { error: txError } = await supabase
    .from('bank_transactions')
    .update({
      matched_receipt_id: receiptId,
      match_confidence: confidence,
      is_manual_match: isManual,
    })
    .eq('id', transactionId)
    .eq('user_id', userId);

  if (txError) {
    console.error('Error matching transaction:', txError);
    return { error: `Failed to match transaction: ${txError.message}` };
  }

  // Update receipt with match
  const { error: rcptError } = await supabase
    .from('receipts')
    .update({
      matched_transaction_id: transactionId,
    })
    .eq('id', receiptId)
    .eq('user_id', userId);

  if (rcptError) {
    console.error('Error matching receipt:', rcptError);
    // Rollback transaction update
    await supabase
      .from('bank_transactions')
      .update({
        matched_receipt_id: null,
        match_confidence: null,
        is_manual_match: false,
      })
      .eq('id', transactionId)
      .eq('user_id', userId);
    return { error: `Failed to match receipt: ${rcptError.message}` };
  }

  return { success: true };
}
