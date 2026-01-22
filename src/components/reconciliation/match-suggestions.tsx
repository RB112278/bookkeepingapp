"use client";

import { format, parseISO } from "date-fns";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfidenceBadge } from "./match-status-badge";
import type { MatchCandidate } from "@/lib/utils/matching";
import { ArrowRight, Check, X, Sparkles } from "lucide-react";

interface MatchSuggestionsProps {
  suggestions: MatchCandidate[];
  onAccept: (transactionId: string, receiptId: string) => Promise<void>;
  onReject: (transactionId: string, receiptId: string) => void;
  onAcceptAll: () => Promise<void>;
  isLoading?: boolean;
}

export function MatchSuggestions({
  suggestions,
  onAccept,
  onReject,
  onAcceptAll,
  isLoading = false,
}: MatchSuggestionsProps) {
  if (suggestions.length === 0) {
    return null;
  }

  const formatCurrency = (amount: number | null) => {
    if (amount === null) return "N/A";
    return new Intl.NumberFormat("en-CA", {
      style: "currency",
      currency: "CAD",
    }).format(Math.abs(amount));
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return "N/A";
    return format(parseISO(dateStr), "MMM d, yyyy");
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-blue-500" />
            Suggested Matches ({suggestions.length})
          </CardTitle>
          <Button
            size="sm"
            onClick={onAcceptAll}
            disabled={isLoading}
          >
            <Check className="h-4 w-4 mr-1" />
            Accept All
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {suggestions.map((suggestion) => (
          <SuggestionRow
            key={`${suggestion.transaction.id}-${suggestion.receipt.id}`}
            suggestion={suggestion}
            onAccept={() =>
              onAccept(suggestion.transaction.id, suggestion.receipt.id)
            }
            onReject={() =>
              onReject(suggestion.transaction.id, suggestion.receipt.id)
            }
            formatCurrency={formatCurrency}
            formatDate={formatDate}
            isLoading={isLoading}
          />
        ))}
      </CardContent>
    </Card>
  );
}

interface SuggestionRowProps {
  suggestion: MatchCandidate;
  onAccept: () => void;
  onReject: () => void;
  formatCurrency: (amount: number | null) => string;
  formatDate: (date: string | null) => string;
  isLoading: boolean;
}

function SuggestionRow({
  suggestion,
  onAccept,
  onReject,
  formatCurrency,
  formatDate,
  isLoading,
}: SuggestionRowProps) {
  const { transaction, receipt, confidence } = suggestion;

  return (
    <div className="flex items-center gap-3 p-3 rounded-lg border bg-muted/30">
      {/* Transaction */}
      <div className="flex-1 min-w-0">
        <p className="font-medium text-sm truncate">{transaction.description}</p>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>{formatDate(transaction.transaction_date)}</span>
          <span>{formatCurrency(transaction.amount)}</span>
        </div>
      </div>

      {/* Arrow */}
      <div className="flex items-center gap-2 shrink-0">
        <ArrowRight className="h-4 w-4 text-muted-foreground" />
        <ConfidenceBadge confidence={confidence} />
        <ArrowRight className="h-4 w-4 text-muted-foreground" />
      </div>

      {/* Receipt */}
      <div className="flex-1 min-w-0 text-right">
        <p className="font-medium text-sm truncate">
          {receipt.vendor || "Unknown Vendor"}
        </p>
        <div className="flex items-center justify-end gap-2 text-xs text-muted-foreground">
          <span>{formatDate(receipt.invoice_date)}</span>
          <span>{formatCurrency(receipt.total_amount)}</span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1 shrink-0">
        <Button
          size="icon"
          variant="ghost"
          className="h-8 w-8 text-green-600 hover:text-green-700 hover:bg-green-100"
          onClick={onAccept}
          disabled={isLoading}
          title="Accept match"
        >
          <Check className="h-4 w-4" />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-100"
          onClick={onReject}
          disabled={isLoading}
          title="Reject match"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
