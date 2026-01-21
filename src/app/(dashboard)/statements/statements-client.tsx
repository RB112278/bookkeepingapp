'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { StatementUploader } from '@/components/transactions/statement-uploader';
import { CSVMappingDialog } from '@/components/transactions/csv-mapping-dialog';
import { TransactionList, TransactionSummary } from '@/components/transactions/transaction-list';
import { uploadStatement, analyzeCSV, importCSVTransactions, updateTransaction, deleteTransaction } from './actions';
import { toast } from 'sonner';
import type { Tables } from '@/types/database';
import type { ColumnMapping } from '@/lib/utils/csv-parser';

type Transaction = Tables<'bank_transactions'>;

interface StatementsClientProps {
  initialTransactions: Transaction[];
  userId: string;
}

export function StatementsClient({ initialTransactions, userId }: StatementsClientProps) {
  const router = useRouter();
  const [transactions, setTransactions] = useState<Transaction[]>(initialTransactions);
  const [isUploading, setIsUploading] = useState(false);

  // CSV mapping dialog state
  const [csvDialogOpen, setCsvDialogOpen] = useState(false);
  const [csvContent, setCsvContent] = useState<string>('');
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [csvSampleRows, setCsvSampleRows] = useState<Record<string, string>[]>([]);
  const [suggestedMapping, setSuggestedMapping] = useState<Partial<ColumnMapping> | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  const handleUploadPDF = useCallback(
    async (file: File) => {
      setIsUploading(true);
      const formData = new FormData();
      formData.append('file', file);

      const result = await uploadStatement(formData);
      setIsUploading(false);

      if (result.error) {
        toast.error(result.error);
        return;
      }

      toast.success(`Extracted ${result.transactions?.length || 0} transactions`);
      router.refresh();
    },
    [router]
  );

  const handleUploadCSV = useCallback(
    async (file: File) => {
      // Read and analyze the CSV
      const content = await file.text();
      setCsvContent(content);

      const formData = new FormData();
      formData.append('file', file);

      const result = await analyzeCSV(formData);

      if (result.error) {
        toast.error(result.error);
        return;
      }

      setCsvHeaders(result.headers || []);
      setCsvSampleRows(result.sampleRows || []);
      setSuggestedMapping(result.suggestedMapping || null);
      setCsvDialogOpen(true);
    },
    []
  );

  const handleConfirmMapping = useCallback(
    async (mapping: ColumnMapping) => {
      setIsImporting(true);
      const result = await importCSVTransactions(csvContent, mapping);
      setIsImporting(false);

      if (result.error) {
        toast.error(result.error);
        return;
      }

      toast.success(`Imported ${result.count} transactions`);
      setCsvDialogOpen(false);
      setCsvContent('');
      router.refresh();
    },
    [csvContent, router]
  );

  const handleUpdateTransaction = useCallback(
    async (id: string, updates: Partial<Transaction>) => {
      const result = await updateTransaction(id, updates);

      if (result.error) {
        toast.error(result.error);
        return;
      }

      setTransactions((prev) =>
        prev.map((t) => (t.id === id ? { ...t, ...updates } : t))
      );
      toast.success('Transaction updated');
    },
    []
  );

  const handleDeleteTransaction = useCallback(
    async (id: string) => {
      const result = await deleteTransaction(id);

      if (result.error) {
        toast.error(result.error);
        return;
      }

      setTransactions((prev) => prev.filter((t) => t.id !== id));
      toast.success('Transaction deleted');
    },
    []
  );

  return (
    <>
      <StatementUploader
        onUploadPDF={handleUploadPDF}
        onUploadCSV={handleUploadCSV}
        disabled={isUploading}
      />

      {transactions.length > 0 && (
        <TransactionSummary transactions={transactions} />
      )}

      <TransactionList
        transactions={transactions}
        emptyMessage="No transactions yet. Import your first bank statement above."
      />

      <CSVMappingDialog
        open={csvDialogOpen}
        onOpenChange={setCsvDialogOpen}
        headers={csvHeaders}
        sampleRows={csvSampleRows}
        suggestedMapping={suggestedMapping}
        onConfirm={handleConfirmMapping}
        isLoading={isImporting}
      />
    </>
  );
}
