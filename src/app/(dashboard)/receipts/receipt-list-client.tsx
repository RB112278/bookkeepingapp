'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { ReceiptUploader } from '@/components/receipts/receipt-uploader';
import { ReceiptCard } from '@/components/receipts/receipt-card';
import { useReceiptSubscription } from '@/hooks/use-receipt-subscription';
import { uploadReceipts } from './actions';
import { toast } from 'sonner';
import type { Tables } from '@/types/database';

type Receipt = Tables<'receipts'>;

interface ReceiptListClientProps {
  initialReceipts: Receipt[];
  userId: string;
}

export function ReceiptListClient({ initialReceipts, userId }: ReceiptListClientProps) {
  const router = useRouter();
  const [receipts, setReceipts] = useState<Receipt[]>(initialReceipts);

  // Real-time subscription for receipt updates
  useReceiptSubscription({
    userId,
    onInsert: useCallback((newReceipt: Receipt) => {
      setReceipts((prev) => {
        // Check if receipt already exists (from optimistic update)
        if (prev.some((r) => r.id === newReceipt.id)) {
          return prev;
        }
        return [newReceipt, ...prev];
      });
    }, []),
    onUpdate: useCallback((updatedReceipt: Receipt) => {
      setReceipts((prev) =>
        prev.map((r) => (r.id === updatedReceipt.id ? updatedReceipt : r))
      );
      // Notify user when processing completes
      if (updatedReceipt.status === 'processed') {
        toast.success(`Receipt from ${updatedReceipt.vendor || 'Unknown'} processed`);
      } else if (updatedReceipt.status === 'failed') {
        toast.error(`Failed to process receipt`);
      }
    }, []),
    onDelete: useCallback((deletedReceipt: Receipt) => {
      setReceipts((prev) => prev.filter((r) => r.id !== deletedReceipt.id));
    }, []),
  });

  const handleUpload = useCallback(
    async (files: File[]) => {
      const formData = new FormData();
      files.forEach((file) => {
        formData.append('files', file);
      });

      const result = await uploadReceipts(formData);

      if (result.error) {
        toast.error(result.error);
        return;
      }

      if (result.receipts) {
        setReceipts((prev) => [...result.receipts!, ...prev]);
        toast.success(`${files.length} receipt(s) uploaded successfully`);
      }

      // Refresh to get updated data
      router.refresh();
    },
    [router]
  );

  return (
    <>
      <ReceiptUploader onUpload={handleUpload} />

      {receipts.length === 0 ? (
        <div className="rounded-lg border border-dashed p-8 text-center">
          <p className="text-muted-foreground">
            No receipts yet. Upload your first receipt above.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {receipts.map((receipt) => (
            <ReceiptCard key={receipt.id} receipt={receipt} />
          ))}
        </div>
      )}
    </>
  );
}
