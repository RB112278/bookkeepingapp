import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { Button } from '@/components/ui/button';
import { ProcessingStatusCard } from '@/components/receipts/processing-status';
import { ReceiptDetailClient } from './receipt-detail-client';

interface ReceiptDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function ReceiptDetailPage({ params }: ReceiptDetailPageProps) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: receipt, error } = await supabase
    .from('receipts')
    .select('*')
    .eq('id', id)
    .single();

  if (error || !receipt) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/dashboard/receipts">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold">
            {receipt.vendor || 'Receipt Details'}
          </h1>
          <p className="text-muted-foreground">
            {receipt.invoice_date || 'No date'} • {receipt.category || 'Uncategorized'}
          </p>
        </div>
      </div>

      <ReceiptDetailClient receipt={receipt} />
    </div>
  );
}
