'use client';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { Tables } from '@/types/database';

type Transaction = Tables<'bank_transactions'>;

interface TransactionListProps {
  transactions: Transaction[];
  onTransactionClick?: (transaction: Transaction) => void;
  emptyMessage?: string;
}

const categoryColors: Record<string, string> = {
  'Groceries': 'bg-green-100 text-green-800',
  'Dining': 'bg-orange-100 text-orange-800',
  'Transportation': 'bg-blue-100 text-blue-800',
  'Utilities': 'bg-yellow-100 text-yellow-800',
  'Shopping': 'bg-pink-100 text-pink-800',
  'Transfer': 'bg-purple-100 text-purple-800',
  'ATM': 'bg-gray-100 text-gray-800',
  'Fee': 'bg-red-100 text-red-800',
  'Income': 'bg-emerald-100 text-emerald-800',
  'Other': 'bg-slate-100 text-slate-800',
};

// Derive match status from matched_receipt_id
type MatchStatus = 'matched' | 'unmatched';

function getMatchStatus(transaction: Transaction): MatchStatus {
  return transaction.matched_receipt_id ? 'matched' : 'unmatched';
}

export function TransactionList({
  transactions,
  onTransactionClick,
  emptyMessage = 'No transactions found',
}: TransactionListProps) {
  if (transactions.length === 0) {
    return (
      <Card>
        <CardContent className="flex h-32 items-center justify-center">
          <p className="text-muted-foreground">{emptyMessage}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Transactions ({transactions.length})</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Match</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transactions.map((transaction) => (
                <TableRow
                  key={transaction.id}
                  className={cn(
                    onTransactionClick && 'cursor-pointer hover:bg-muted/50'
                  )}
                  onClick={() => onTransactionClick?.(transaction)}
                >
                  <TableCell className="whitespace-nowrap">
                    {transaction.transaction_date}
                  </TableCell>
                  <TableCell className="max-w-[300px] truncate">
                    {transaction.description}
                  </TableCell>
                  <TableCell>
                    {transaction.category && (
                      <Badge
                        variant="secondary"
                        className={cn(
                          'font-normal',
                          categoryColors[transaction.category] || categoryColors['Other']
                        )}
                      >
                        {transaction.category}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell
                    className={cn(
                      'text-right font-medium tabular-nums',
                      transaction.amount < 0 ? 'text-red-600' : 'text-green-600'
                    )}
                  >
                    {transaction.amount < 0 ? '-' : '+'}$
                    {Math.abs(transaction.amount).toFixed(2)}
                  </TableCell>
                  <TableCell>
                    <TransactionMatchBadge status={getMatchStatus(transaction)} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}

function TransactionMatchBadge({ status }: { status: MatchStatus }) {
  const config: Record<MatchStatus, { variant: 'default' | 'outline'; label: string }> = {
    matched: { variant: 'default', label: 'Matched' },
    unmatched: { variant: 'outline', label: 'Unmatched' },
  };

  const { variant, label } = config[status];

  return <Badge variant={variant}>{label}</Badge>;
}

// Summary stats component
interface TransactionSummaryProps {
  transactions: Transaction[];
}

export function TransactionSummary({ transactions }: TransactionSummaryProps) {
  const totalExpenses = transactions
    .filter((t) => t.amount < 0)
    .reduce((sum, t) => sum + Math.abs(t.amount), 0);

  const totalIncome = transactions
    .filter((t) => t.amount > 0)
    .reduce((sum, t) => sum + t.amount, 0);

  const netAmount = totalIncome - totalExpenses;

  const matchedCount = transactions.filter((t) => t.matched_receipt_id).length;
  const unmatchedCount = transactions.filter((t) => !t.matched_receipt_id).length;

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <Card>
        <CardContent className="p-4">
          <p className="text-sm text-muted-foreground">Total Expenses</p>
          <p className="text-2xl font-bold text-red-600">
            -${totalExpenses.toFixed(2)}
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="p-4">
          <p className="text-sm text-muted-foreground">Total Income</p>
          <p className="text-2xl font-bold text-green-600">
            +${totalIncome.toFixed(2)}
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="p-4">
          <p className="text-sm text-muted-foreground">Net Amount</p>
          <p
            className={cn(
              'text-2xl font-bold',
              netAmount >= 0 ? 'text-green-600' : 'text-red-600'
            )}
          >
            {netAmount >= 0 ? '+' : '-'}${Math.abs(netAmount).toFixed(2)}
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="p-4">
          <p className="text-sm text-muted-foreground">Match Status</p>
          <p className="text-2xl font-bold">
            {matchedCount}/{transactions.length}
          </p>
          <p className="text-xs text-muted-foreground">
            {unmatchedCount} unmatched
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
