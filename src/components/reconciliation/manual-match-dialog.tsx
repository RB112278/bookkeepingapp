"use client";

import { useState } from "react";
import { format, parseISO } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ConfidenceBadge } from "./match-status-badge";
import { findMatchesForTransaction, type Receipt, type BankTransaction, type MatchCandidate } from "@/lib/utils/matching";
import { cn } from "@/lib/utils";
import { Receipt as ReceiptIcon, Calendar, DollarSign, Store } from "lucide-react";

interface ManualMatchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transaction: BankTransaction | null;
  availableReceipts: Receipt[];
  onMatch: (transactionId: string, receiptId: string) => Promise<void>;
}

export function ManualMatchDialog({
  open,
  onOpenChange,
  transaction,
  availableReceipts,
  onMatch,
}: ManualMatchDialogProps) {
  const [selectedReceiptId, setSelectedReceiptId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Get match suggestions for this transaction
  const suggestions = transaction
    ? findMatchesForTransaction(transaction, availableReceipts)
    : [];

  // Get unmatched receipts that aren't in suggestions
  const suggestionIds = new Set(suggestions.map((s) => s.receipt.id));
  const otherReceipts = availableReceipts.filter(
    (r) => !r.matched_transaction_id && !suggestionIds.has(r.id)
  );

  const handleMatch = async () => {
    if (!transaction || !selectedReceiptId) return;

    setIsLoading(true);
    try {
      await onMatch(transaction.id, selectedReceiptId);
      onOpenChange(false);
      setSelectedReceiptId(null);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setSelectedReceiptId(null);
    onOpenChange(false);
  };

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

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Match Transaction to Receipt</DialogTitle>
          <DialogDescription>
            Select a receipt to link with this transaction.
          </DialogDescription>
        </DialogHeader>

        {transaction && (
          <div className="rounded-lg border bg-muted/50 p-4">
            <div className="text-sm font-medium text-muted-foreground mb-2">
              Transaction
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">{transaction.description}</p>
                <p className="text-sm text-muted-foreground">
                  {formatDate(transaction.transaction_date)}
                </p>
              </div>
              <div className="text-right">
                <p className="font-semibold text-lg">
                  {formatCurrency(Math.abs(transaction.amount))}
                </p>
                {transaction.card_last4 && (
                  <p className="text-sm text-muted-foreground">
                    Card: ****{transaction.card_last4}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        <ScrollArea className="max-h-[400px] pr-4">
          {suggestions.length > 0 && (
            <div className="mb-4">
              <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
                <span className="text-blue-600">Suggested Matches</span>
              </h4>
              <div className="space-y-2">
                {suggestions.map((suggestion) => (
                  <ReceiptOption
                    key={suggestion.receipt.id}
                    receipt={suggestion.receipt}
                    confidence={suggestion.confidence}
                    selected={selectedReceiptId === suggestion.receipt.id}
                    onSelect={() => setSelectedReceiptId(suggestion.receipt.id)}
                    formatCurrency={formatCurrency}
                    formatDate={formatDate}
                  />
                ))}
              </div>
            </div>
          )}

          {otherReceipts.length > 0 && (
            <div>
              <h4 className="text-sm font-medium mb-2 text-muted-foreground">
                Other Unmatched Receipts
              </h4>
              <div className="space-y-2">
                {otherReceipts.map((receipt) => (
                  <ReceiptOption
                    key={receipt.id}
                    receipt={receipt}
                    selected={selectedReceiptId === receipt.id}
                    onSelect={() => setSelectedReceiptId(receipt.id)}
                    formatCurrency={formatCurrency}
                    formatDate={formatDate}
                  />
                ))}
              </div>
            </div>
          )}

          {suggestions.length === 0 && otherReceipts.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              <ReceiptIcon className="h-12 w-12 mx-auto mb-2 opacity-50" />
              <p>No unmatched receipts available</p>
            </div>
          )}
        </ScrollArea>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button
            onClick={handleMatch}
            disabled={!selectedReceiptId || isLoading}
          >
            {isLoading ? "Matching..." : "Link Receipt"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface ReceiptOptionProps {
  receipt: Receipt;
  confidence?: number;
  selected: boolean;
  onSelect: () => void;
  formatCurrency: (amount: number | null) => string;
  formatDate: (date: string | null) => string;
}

function ReceiptOption({
  receipt,
  confidence,
  selected,
  onSelect,
  formatCurrency,
  formatDate,
}: ReceiptOptionProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "w-full rounded-lg border p-3 text-left transition-colors",
        selected
          ? "border-primary bg-primary/5 ring-2 ring-primary"
          : "hover:bg-muted/50"
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <Store className="h-4 w-4 text-muted-foreground shrink-0" />
            <span className="font-medium truncate">
              {receipt.vendor || "Unknown Vendor"}
            </span>
            {confidence !== undefined && (
              <ConfidenceBadge confidence={confidence} />
            )}
          </div>
          <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
            <span className="flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              {formatDate(receipt.invoice_date)}
            </span>
            {receipt.description && (
              <span className="truncate">{receipt.description}</span>
            )}
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className="flex items-center gap-1 font-semibold">
            <DollarSign className="h-4 w-4" />
            {formatCurrency(receipt.total_amount)}
          </div>
          {receipt.card_last4 && (
            <p className="text-xs text-muted-foreground">
              ****{receipt.card_last4}
            </p>
          )}
        </div>
      </div>
    </button>
  );
}
