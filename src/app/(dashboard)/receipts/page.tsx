import { Suspense } from 'react';
import { createClient } from '@/lib/supabase/server';
import { ReceiptUploader } from '@/components/receipts/receipt-uploader';
import { ReceiptCard, ReceiptCardSkeleton } from '@/components/receipts/receipt-card';
import { ReceiptListClient } from './receipt-list-client';

export default async function ReceiptsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: receipts, error } = await supabase
    .from('receipts')
    .select('*')
    .order('created_at', { ascending: false });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Receipts</h1>
        <p className="text-muted-foreground">
          Upload and manage your expense receipts
        </p>
      </div>

      <ReceiptListClient initialReceipts={receipts || []} userId={user?.id || ''} />
    </div>
  );
}
