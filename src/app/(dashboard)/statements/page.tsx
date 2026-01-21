import { createClient } from '@/lib/supabase/server';
import { StatementsClient } from './statements-client';

export default async function StatementsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: transactions, error } = await supabase
    .from('bank_transactions')
    .select('*')
    .order('transaction_date', { ascending: false });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Bank Statements</h1>
        <p className="text-muted-foreground">
          Import transactions from bank statements or CSV exports
        </p>
      </div>

      <StatementsClient
        initialTransactions={transactions || []}
        userId={user?.id || ''}
      />
    </div>
  );
}
