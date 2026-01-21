'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Trash2, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { ProcessingStatusCard } from '@/components/receipts/processing-status';
import { ReceiptEditForm } from '@/components/receipts/receipt-edit-form';
import { updateReceipt, deleteReceipt, retryExtraction } from '../actions';
import { toast } from 'sonner';
import type { ReceiptFormData } from '@/lib/gemini/schemas';
import type { Tables } from '@/types/database';

type Receipt = Tables<'receipts'>;

interface ReceiptDetailClientProps {
  receipt: Receipt;
}

export function ReceiptDetailClient({ receipt }: ReceiptDetailClientProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isRetrying, setIsRetrying] = useState(false);

  const handleSubmit = async (data: ReceiptFormData) => {
    setIsSubmitting(true);
    const result = await updateReceipt(receipt.id, data);
    setIsSubmitting(false);

    if (result.error) {
      toast.error(result.error);
    } else {
      toast.success('Receipt updated successfully');
      router.refresh();
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    const result = await deleteReceipt(receipt.id);
    setIsDeleting(false);

    if (result.error) {
      toast.error(result.error);
    } else {
      toast.success('Receipt deleted');
      router.push('/dashboard/receipts');
    }
  };

  const handleRetry = async () => {
    setIsRetrying(true);
    const result = await retryExtraction(receipt.id);
    setIsRetrying(false);

    if (result.error) {
      toast.error(result.error);
    } else {
      toast.success('Extraction started');
      router.refresh();
    }
  };

  // Determine if the file is an image or PDF
  const isImage = receipt.source_file_url?.match(/\.(jpg|jpeg|png|webp|heic)$/i);

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Left column - File preview and status */}
      <div className="space-y-6">
        <ProcessingStatusCard
          status={receipt.status}
          confidence={receipt.extraction_confidence}
          onRetry={receipt.status === 'failed' ? handleRetry : undefined}
          isRetrying={isRetrying}
        />

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Original File</CardTitle>
            <Button variant="outline" size="sm" asChild>
              <a
                href={receipt.source_file_url}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink className="mr-2 h-4 w-4" />
                Open
              </a>
            </Button>
          </CardHeader>
          <CardContent>
            {isImage ? (
              <div className="relative aspect-[3/4] w-full overflow-hidden rounded-lg border bg-muted">
                <Image
                  src={receipt.source_file_url}
                  alt="Receipt"
                  fill
                  className="object-contain"
                  unoptimized
                />
              </div>
            ) : (
              <div className="flex aspect-[3/4] items-center justify-center rounded-lg border bg-muted">
                <div className="text-center">
                  <p className="text-lg font-medium">PDF Document</p>
                  <p className="text-sm text-muted-foreground">
                    Click &quot;Open&quot; to view
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" className="w-full">
              <Trash2 className="mr-2 h-4 w-4" />
              Delete Receipt
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Receipt</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete this receipt? This action cannot
                be undone. The receipt file and all associated data will be
                permanently removed.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDelete}
                disabled={isDeleting}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {isDeleting ? 'Deleting...' : 'Delete'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      {/* Right column - Edit form */}
      <div>
        <ReceiptEditForm
          receipt={receipt}
          onSubmit={handleSubmit}
          isSubmitting={isSubmitting}
        />
      </div>
    </div>
  );
}
