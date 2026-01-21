'use client';

import Link from 'next/link';
import { format } from 'date-fns';
import { Receipt, Clock, CheckCircle, XCircle, FileText } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { Tables } from '@/types/database';

type Receipt = Tables<'receipts'>;

interface ReceiptCardProps {
  receipt: Receipt;
}

const statusConfig = {
  pending: {
    label: 'Processing',
    icon: Clock,
    variant: 'secondary' as const,
    className: 'text-yellow-600',
  },
  processed: {
    label: 'Completed',
    icon: CheckCircle,
    variant: 'default' as const,
    className: 'text-green-600',
  },
  failed: {
    label: 'Failed',
    icon: XCircle,
    variant: 'destructive' as const,
    className: 'text-red-600',
  },
};

export function ReceiptCard({ receipt }: ReceiptCardProps) {
  const status = statusConfig[receipt.status];
  const StatusIcon = status.icon;

  const formattedDate = receipt.invoice_date
    ? format(new Date(receipt.invoice_date), 'MMM d, yyyy')
    : 'No date';

  const formattedAmount = receipt.total_amount
    ? new Intl.NumberFormat('en-CA', {
        style: 'currency',
        currency: 'CAD',
      }).format(receipt.total_amount)
    : '—';

  return (
    <Link href={`/dashboard/receipts/${receipt.id}`}>
      <Card className="transition-colors hover:bg-muted/50">
        <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
          <div className="flex items-center gap-2">
            <div className="rounded-md bg-muted p-2">
              <Receipt className="h-4 w-4" />
            </div>
            <div>
              <p className="font-medium leading-none">
                {receipt.vendor || 'Unknown Vendor'}
              </p>
              <p className="text-sm text-muted-foreground">{formattedDate}</p>
            </div>
          </div>
          <Badge variant={status.variant} className="ml-2">
            <StatusIcon className={cn('mr-1 h-3 w-3', status.className)} />
            {status.label}
          </Badge>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              {receipt.category && (
                <Badge variant="outline" className="text-xs">
                  {receipt.category}
                </Badge>
              )}
              {receipt.description && (
                <p className="text-sm text-muted-foreground line-clamp-1">
                  {receipt.description}
                </p>
              )}
            </div>
            <p className="text-lg font-semibold">{formattedAmount}</p>
          </div>
          {receipt.matched_transaction_id && (
            <div className="mt-2 flex items-center gap-1 text-xs text-green-600">
              <CheckCircle className="h-3 w-3" />
              <span>Matched to transaction</span>
            </div>
          )}
        </CardContent>
      </Card>
    </Link>
  );
}

export function ReceiptCardSkeleton() {
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
        <div className="flex items-center gap-2">
          <div className="h-10 w-10 animate-pulse rounded-md bg-muted" />
          <div className="space-y-2">
            <div className="h-4 w-32 animate-pulse rounded bg-muted" />
            <div className="h-3 w-24 animate-pulse rounded bg-muted" />
          </div>
        </div>
        <div className="h-6 w-20 animate-pulse rounded-full bg-muted" />
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between">
          <div className="h-5 w-24 animate-pulse rounded-full bg-muted" />
          <div className="h-6 w-20 animate-pulse rounded bg-muted" />
        </div>
      </CardContent>
    </Card>
  );
}
