'use client';

import { useState, useTransition, useMemo } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  ReconciliationTable,
  MatchSuggestions,
} from '@/components/reconciliation';
import {
  runAutoMatching,
  type Receipt,
  type BankTransaction,
  type ReconciliationSummary,
  type MatchCandidate,
} from '@/lib/utils/matching';
import { runMatching, manualMatch, unmatch } from './actions';
import {
  RefreshCw,
  CheckCircle2,
  Circle,
  DollarSign,
  Receipt as ReceiptIcon,
  CreditCard,
} from 'lucide-react';

interface ReconciliationClientProps {
  initialReceipts: Receipt[];
  initialTransactions: BankTransaction[];
  initialSummary: ReconciliationSummary;
}

export function ReconciliationClient({
  initialReceipts,
  initialTransactions,
  initialSummary,
}: ReconciliationClientProps) {
  const [receipts, setReceipts] = useState(initialReceipts);
  const [transactions, setTransactions] = useState(initialTransactions);
  const [summary, setSummary] = useState(initialSummary);
  const [isPending, startTransition] = useTransition();
  const [rejectedSuggestions, setRejectedSuggestions] = useState<Set<string>>(
    new Set()
  );

  // Calculate suggestions from unmatched items
  const suggestions = useMemo(() => {
    const unmatchedReceipts = receipts.filter((r) => !r.matched_transaction_id);
    const unmatchedTransactions = transactions.filter(
      (t) => !t.matched_receipt_id
    );

    // Get all potential matches
    const allCandidates: MatchCandidate[] = [];
    for (const receipt of unmatchedReceipts) {
      if (!receipt.invoice_date || receipt.total_amount === null) continue;

      for (const transaction of unmatchedTransactions) {
        // Skip rejected suggestions
        const key = `${transaction.id}-${receipt.id}`;
        if (rejectedSuggestions.has(key)) continue;

        // Check amount match
        if (
          Math.abs(Math.abs(transaction.amount) - receipt.total_amount) >= 0.01
        )
          continue;

        // Calculate date diff
        const txnDate = new Date(transaction.transaction_date);
        const rcptDate = new Date(receipt.invoice_date);
        const daysDiff = Math.abs(
          (txnDate.getTime() - rcptDate.getTime()) / (1000 * 60 * 60 * 24)
        );

        if (daysDiff > 3) continue;

        let confidence = 0;
        if (daysDiff === 0) confidence = 1.0;
        else if (daysDiff <= 1) confidence = 0.9;
        else if (daysDiff <= 2) confidence = 0.8;
        else confidence = 0.7;

        allCandidates.push({ transaction, receipt, confidence });
      }
    }

    // Sort by confidence and return top suggestions
    return allCandidates
      .sort((a, b) => b.confidence - a.confidence)
      .slice(0, 10);
  }, [receipts, transactions, rejectedSuggestions]);

  const handleRunMatching = async () => {
    startTransition(async () => {
      const result = await runMatching();

      if (result.error) {
        toast.error(result.error);
        return;
      }

      if (result.matchCount === 0) {
        toast.info('No new matches found');
      } else {
        toast.success(`Matched ${result.matchCount} transactions`);
        // Refresh data by reloading the page
        window.location.reload();
      }
    });
  };

  const handleManualMatch = async (
    transactionId: string,
    receiptId: string
  ) => {
    startTransition(async () => {
      const result = await manualMatch(transactionId, receiptId);

      if (result.error) {
        toast.error(result.error);
        return;
      }

      toast.success('Transaction matched to receipt');

      // Update local state
      setTransactions((prev) =>
        prev.map((t) =>
          t.id === transactionId
            ? {
                ...t,
                matched_receipt_id: receiptId,
                match_confidence: 1.0,
                is_manual_match: true,
              }
            : t
        )
      );
      setReceipts((prev) =>
        prev.map((r) =>
          r.id === receiptId
            ? { ...r, matched_transaction_id: transactionId }
            : r
        )
      );

      // Update summary
      setSummary((prev) => ({
        ...prev,
        matchedReceipts: prev.matchedReceipts + 1,
        unmatchedReceipts: prev.unmatchedReceipts - 1,
        matchedTransactions: prev.matchedTransactions + 1,
        unmatchedTransactions: prev.unmatchedTransactions - 1,
      }));
    });
  };

  const handleUnmatch = async (transactionId: string, receiptId: string) => {
    startTransition(async () => {
      const result = await unmatch(transactionId, receiptId);

      if (result.error) {
        toast.error(result.error);
        return;
      }

      toast.success('Match removed');

      // Update local state
      setTransactions((prev) =>
        prev.map((t) =>
          t.id === transactionId
            ? {
                ...t,
                matched_receipt_id: null,
                match_confidence: null,
                is_manual_match: false,
              }
            : t
        )
      );
      setReceipts((prev) =>
        prev.map((r) =>
          r.id === receiptId ? { ...r, matched_transaction_id: null } : r
        )
      );

      // Update summary
      setSummary((prev) => ({
        ...prev,
        matchedReceipts: prev.matchedReceipts - 1,
        unmatchedReceipts: prev.unmatchedReceipts + 1,
        matchedTransactions: prev.matchedTransactions - 1,
        unmatchedTransactions: prev.unmatchedTransactions + 1,
      }));
    });
  };

  const handleAcceptSuggestion = async (
    transactionId: string,
    receiptId: string
  ) => {
    await handleManualMatch(transactionId, receiptId);
  };

  const handleRejectSuggestion = (
    transactionId: string,
    receiptId: string
  ) => {
    setRejectedSuggestions((prev) => {
      const next = new Set(prev);
      next.add(`${transactionId}-${receiptId}`);
      return next;
    });
  };

  const handleAcceptAllSuggestions = async () => {
    for (const suggestion of suggestions) {
      await handleAcceptSuggestion(
        suggestion.transaction.id,
        suggestion.receipt.id
      );
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-CA', {
      style: 'currency',
      currency: 'CAD',
    }).format(amount);
  };

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Receipts</CardTitle>
            <ReceiptIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary.totalReceipts}</div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="flex items-center gap-1 text-green-600">
                <CheckCircle2 className="h-3 w-3" />
                {summary.matchedReceipts} matched
              </span>
              <span className="flex items-center gap-1 text-yellow-600">
                <Circle className="h-3 w-3" />
                {summary.unmatchedReceipts} unmatched
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Transactions</CardTitle>
            <CreditCard className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary.totalTransactions}</div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="flex items-center gap-1 text-green-600">
                <CheckCircle2 className="h-3 w-3" />
                {summary.matchedTransactions} matched
              </span>
              <span className="flex items-center gap-1 text-yellow-600">
                <Circle className="h-3 w-3" />
                {summary.unmatchedTransactions} unmatched
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Matched Amount</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {formatCurrency(summary.matchedAmount)}
            </div>
            <p className="text-xs text-muted-foreground">
              Total reconciled amount
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Unmatched</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">
              {formatCurrency(
                summary.unmatchedReceiptAmount +
                  summary.unmatchedTransactionAmount
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Requires attention
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Auto-match Button */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Transaction Reconciliation</h2>
        <Button onClick={handleRunMatching} disabled={isPending}>
          <RefreshCw
            className={`h-4 w-4 mr-2 ${isPending ? 'animate-spin' : ''}`}
          />
          Run Auto-Match
        </Button>
      </div>

      {/* Match Suggestions */}
      {suggestions.length > 0 && (
        <MatchSuggestions
          suggestions={suggestions}
          onAccept={handleAcceptSuggestion}
          onReject={handleRejectSuggestion}
          onAcceptAll={handleAcceptAllSuggestions}
          isLoading={isPending}
        />
      )}

      {/* Reconciliation Table */}
      <ReconciliationTable
        transactions={transactions}
        receipts={receipts}
        onMatch={handleManualMatch}
        onUnmatch={handleUnmatch}
        isLoading={isPending}
      />
    </div>
  );
}
