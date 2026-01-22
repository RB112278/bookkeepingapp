"use client";

import { useState } from "react";
import { format, parseISO } from "date-fns";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { MatchStatusBadge, ConfidenceBadge } from "./match-status-badge";
import { ManualMatchDialog } from "./manual-match-dialog";
import type { Receipt, BankTransaction, MatchStatus } from "@/lib/utils/matching";
import { Link2, Unlink, ExternalLink } from "lucide-react";
import Link from "next/link";

interface ReconciliationTableProps {
  transactions: BankTransaction[];
  receipts: Receipt[];
  onMatch: (transactionId: string, receiptId: string) => Promise<void>;
  onUnmatch: (transactionId: string, receiptId: string) => Promise<void>;
  isLoading?: boolean;
}

export function ReconciliationTable({
  transactions,
  receipts,
  onMatch,
  onUnmatch,
  isLoading = false,
}: ReconciliationTableProps) {
  const [selectedTransaction, setSelectedTransaction] =
    useState<BankTransaction | null>(null);
  const [matchDialogOpen, setMatchDialogOpen] = useState(false);

  // Create a map of receipt IDs to receipts for quick lookup
  const receiptMap = new Map(receipts.map((r) => [r.id, r]));

  const formatCurrency = (amount: number | null) => {
    if (amount === null) return "N/A";
    return new Intl.NumberFormat("en-CA", {
      style: "currency",
      currency: "CAD",
    }).format(amount);
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return "N/A";
    return format(parseISO(dateStr), "MMM d, yyyy");
  };

  const getTransactionStatus = (
    transaction: BankTransaction
  ): MatchStatus => {
    return transaction.matched_receipt_id ? "matched" : "unmatched";
  };

  const handleOpenMatchDialog = (transaction: BankTransaction) => {
    setSelectedTransaction(transaction);
    setMatchDialogOpen(true);
  };

  const handleUnmatch = async (transaction: BankTransaction) => {
    if (!transaction.matched_receipt_id) return;
    await onUnmatch(transaction.id, transaction.matched_receipt_id);
  };

  // Get unmatched receipts for the dialog
  const unmatchedReceipts = receipts.filter((r) => !r.matched_transaction_id);

  return (
    <>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Transaction</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Matched Receipt</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {transactions.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8">
                  <p className="text-muted-foreground">
                    No transactions found. Import bank statements to see
                    transactions here.
                  </p>
                </TableCell>
              </TableRow>
            ) : (
              transactions.map((transaction) => {
                const matchedReceipt = transaction.matched_receipt_id
                  ? receiptMap.get(transaction.matched_receipt_id)
                  : null;
                const status = getTransactionStatus(transaction);

                return (
                  <TableRow key={transaction.id}>
                    <TableCell className="whitespace-nowrap">
                      {formatDate(transaction.transaction_date)}
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{transaction.description}</p>
                        {transaction.card_last4 && (
                          <p className="text-xs text-muted-foreground">
                            Card: ****{transaction.card_last4}
                          </p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(Math.abs(transaction.amount))}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <MatchStatusBadge status={status} />
                        {transaction.match_confidence !== null && (
                          <ConfidenceBadge
                            confidence={transaction.match_confidence}
                          />
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {matchedReceipt ? (
                        <Link
                          href={`/receipts/${matchedReceipt.id}`}
                          className="flex items-center gap-2 text-sm hover:underline"
                        >
                          <span className="font-medium">
                            {matchedReceipt.vendor || "Receipt"}
                          </span>
                          <span className="text-muted-foreground">
                            ({formatDate(matchedReceipt.invoice_date)})
                          </span>
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      ) : (
                        <span className="text-muted-foreground text-sm">
                          No match
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        {status === "matched" ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleUnmatch(transaction)}
                            disabled={isLoading}
                            title="Unmatch"
                          >
                            <Unlink className="h-4 w-4" />
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleOpenMatchDialog(transaction)}
                            disabled={isLoading}
                            title="Match manually"
                          >
                            <Link2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      <ManualMatchDialog
        open={matchDialogOpen}
        onOpenChange={setMatchDialogOpen}
        transaction={selectedTransaction}
        availableReceipts={unmatchedReceipts}
        onMatch={onMatch}
      />
    </>
  );
}
