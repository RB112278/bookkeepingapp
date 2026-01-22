import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { ReconciliationClient } from './reconciliation-client';
import { getReconciliationData } from './actions';

export const metadata = {
  title: 'Reconciliation - BookKeeping App',
  description: 'Match transactions to receipts',
};

export default async function ReconciliationPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const result = await getReconciliationData();

  if (result.error) {
    return (
      <div className="flex items-center justify-center h-[400px]">
        <p className="text-muted-foreground">{result.error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Reconciliation</h1>
        <p className="text-muted-foreground">
          Match bank transactions to receipts to keep your books balanced.
        </p>
      </div>

      <ReconciliationClient
        initialReceipts={result.receipts || []}
        initialTransactions={result.transactions || []}
        initialSummary={
          result.summary || {
            totalReceipts: 0,
            matchedReceipts: 0,
            unmatchedReceipts: 0,
            totalTransactions: 0,
            matchedTransactions: 0,
            unmatchedTransactions: 0,
            matchedAmount: 0,
            unmatchedReceiptAmount: 0,
            unmatchedTransactionAmount: 0,
          }
        }
      />
    </div>
  );
}
