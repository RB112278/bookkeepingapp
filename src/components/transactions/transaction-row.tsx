'use client';

import { useState } from 'react';
import { MoreHorizontal, Pencil, Link, Unlink, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { EXPENSE_CATEGORIES } from '@/lib/gemini/prompts';
import type { Tables } from '@/types/database';

type Transaction = Tables<'bank_transactions'>;

interface TransactionRowProps {
  transaction: Transaction;
  onUpdate?: (id: string, updates: Partial<Transaction>) => void;
  onDelete?: (id: string) => void;
  onMatch?: (id: string) => void;
  onUnmatch?: (id: string) => void;
  isEditing?: boolean;
  onEditToggle?: (editing: boolean) => void;
}

const categoryColors: Record<string, string> = {
  'Office Supplies': 'bg-amber-100 text-amber-800',
  'Travel': 'bg-sky-100 text-sky-800',
  'Meals & Entertainment': 'bg-orange-100 text-orange-800',
  'Utilities': 'bg-yellow-100 text-yellow-800',
  'Software & Subscriptions': 'bg-violet-100 text-violet-800',
  'Hardware & Equipment': 'bg-slate-100 text-slate-800',
  'Professional Services': 'bg-indigo-100 text-indigo-800',
  'Marketing & Advertising': 'bg-pink-100 text-pink-800',
  'Insurance': 'bg-teal-100 text-teal-800',
  'Rent & Facilities': 'bg-stone-100 text-stone-800',
  'Transportation': 'bg-blue-100 text-blue-800',
  'Communication': 'bg-cyan-100 text-cyan-800',
  'Bank Fees': 'bg-red-100 text-red-800',
  'Other': 'bg-gray-100 text-gray-800',
};

export function TransactionRow({
  transaction,
  onUpdate,
  onDelete,
  onMatch,
  onUnmatch,
  isEditing = false,
  onEditToggle,
}: TransactionRowProps) {
  const [editedCategory, setEditedCategory] = useState(transaction.category || '');
  const [editedNotes, setEditedNotes] = useState(transaction.notes || '');

  const handleSave = () => {
    onUpdate?.(transaction.id, {
      category: editedCategory || null,
      notes: editedNotes || null,
    });
    onEditToggle?.(false);
  };

  const handleCancel = () => {
    setEditedCategory(transaction.category || '');
    setEditedNotes(transaction.notes || '');
    onEditToggle?.(false);
  };

  if (isEditing) {
    return (
      <div className="flex flex-col gap-3 rounded-lg border bg-muted/30 p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-medium">{transaction.description}</p>
            <p className="text-sm text-muted-foreground">
              {transaction.transaction_date}
            </p>
          </div>
          <p
            className={cn(
              'text-lg font-bold tabular-nums',
              transaction.amount < 0 ? 'text-red-600' : 'text-green-600'
            )}
          >
            {transaction.amount < 0 ? '-' : '+'}$
            {Math.abs(transaction.amount).toFixed(2)}
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="text-sm font-medium">Category</label>
            <Select value={editedCategory} onValueChange={setEditedCategory}>
              <SelectTrigger>
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {EXPENSE_CATEGORIES.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-sm font-medium">Notes</label>
            <Input
              value={editedNotes}
              onChange={(e) => setEditedNotes(e.target.value)}
              placeholder="Add notes..."
            />
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={handleCancel}>
            Cancel
          </Button>
          <Button size="sm" onClick={handleSave}>
            Save
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between rounded-lg border p-4 transition-colors hover:bg-muted/30">
      <div className="flex items-center gap-4">
        <div>
          <p className="font-medium">{transaction.description}</p>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>{transaction.transaction_date}</span>
            {transaction.category && (
              <>
                <span>•</span>
                <Badge
                  variant="secondary"
                  className={cn(
                    'font-normal',
                    categoryColors[transaction.category] || categoryColors['Other']
                  )}
                >
                  {transaction.category}
                </Badge>
              </>
            )}
            {transaction.matched_receipt_id && (
              <>
                <span>•</span>
                <Badge variant="default" className="gap-1">
                  <Link className="h-3 w-3" />
                  Matched
                </Badge>
              </>
            )}
          </div>
          {transaction.notes && (
            <p className="mt-1 text-sm text-muted-foreground">{transaction.notes}</p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <p
          className={cn(
            'text-lg font-bold tabular-nums',
            transaction.amount < 0 ? 'text-red-600' : 'text-green-600'
          )}
        >
          {transaction.amount < 0 ? '-' : '+'}$
          {Math.abs(transaction.amount).toFixed(2)}
        </p>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onEditToggle?.(true)}>
              <Pencil className="mr-2 h-4 w-4" />
              Edit
            </DropdownMenuItem>
            {transaction.matched_receipt_id ? (
              <DropdownMenuItem onClick={() => onUnmatch?.(transaction.id)}>
                <Unlink className="mr-2 h-4 w-4" />
                Unmatch
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem onClick={() => onMatch?.(transaction.id)}>
                <Link className="mr-2 h-4 w-4" />
                Find Match
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-destructive"
              onClick={() => onDelete?.(transaction.id)}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
