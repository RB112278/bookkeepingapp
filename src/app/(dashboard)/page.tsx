import { createClient } from '@/lib/supabase/server';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Receipt, CreditCard, FileCheck, TrendingUp } from 'lucide-react';
import Link from 'next/link';

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Get counts for dashboard stats
  const [receiptsResult, transactionsResult] = await Promise.all([
    supabase.from('receipts').select('id', { count: 'exact', head: true }),
    supabase.from('bank_transactions').select('id', { count: 'exact', head: true }),
  ]);

  const receiptsCount = receiptsResult.count ?? 0;
  const transactionsCount = transactionsResult.count ?? 0;

  // Get matched counts
  const [matchedReceiptsResult, matchedTransactionsResult] = await Promise.all([
    supabase
      .from('receipts')
      .select('id', { count: 'exact', head: true })
      .not('matched_transaction_id', 'is', null),
    supabase
      .from('bank_transactions')
      .select('id', { count: 'exact', head: true })
      .not('matched_receipt_id', 'is', null),
  ]);

  const matchedCount = matchedReceiptsResult.count ?? 0;

  const stats = [
    {
      title: 'Total Receipts',
      value: receiptsCount,
      description: 'Uploaded receipts',
      icon: Receipt,
      href: '/dashboard/receipts',
    },
    {
      title: 'Total Transactions',
      value: transactionsCount,
      description: 'Imported transactions',
      icon: CreditCard,
      href: '/dashboard/statements',
    },
    {
      title: 'Matched',
      value: matchedCount,
      description: 'Reconciled items',
      icon: FileCheck,
      href: '/dashboard/reconciliation',
    },
    {
      title: 'Match Rate',
      value: receiptsCount > 0 ? `${Math.round((matchedCount / receiptsCount) * 100)}%` : '0%',
      description: 'Of receipts matched',
      icon: TrendingUp,
      href: '/dashboard/reconciliation',
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">
          Welcome back, {user?.email}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Link key={stat.title} href={stat.href}>
            <Card className="transition-colors hover:bg-muted/50">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  {stat.title}
                </CardTitle>
                <stat.icon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
                <p className="text-xs text-muted-foreground">
                  {stat.description}
                </p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Common tasks to get started</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2">
            <Link
              href="/dashboard/receipts"
              className="flex items-center gap-2 rounded-lg border p-3 transition-colors hover:bg-muted"
            >
              <Receipt className="h-5 w-5" />
              <div>
                <p className="font-medium">Upload Receipts</p>
                <p className="text-sm text-muted-foreground">
                  Add receipt images or PDFs for AI extraction
                </p>
              </div>
            </Link>
            <Link
              href="/dashboard/statements"
              className="flex items-center gap-2 rounded-lg border p-3 transition-colors hover:bg-muted"
            >
              <CreditCard className="h-5 w-5" />
              <div>
                <p className="font-medium">Import Statements</p>
                <p className="text-sm text-muted-foreground">
                  Upload bank statements or CSV files
                </p>
              </div>
            </Link>
            <Link
              href="/dashboard/reconciliation"
              className="flex items-center gap-2 rounded-lg border p-3 transition-colors hover:bg-muted"
            >
              <FileCheck className="h-5 w-5" />
              <div>
                <p className="font-medium">Reconcile</p>
                <p className="text-sm text-muted-foreground">
                  Match transactions to receipts
                </p>
              </div>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Getting Started</CardTitle>
            <CardDescription>Steps to set up your expense tracking</CardDescription>
          </CardHeader>
          <CardContent>
            <ol className="list-inside list-decimal space-y-2 text-sm">
              <li className={receiptsCount > 0 ? 'text-muted-foreground line-through' : ''}>
                Upload your first receipt
              </li>
              <li className={transactionsCount > 0 ? 'text-muted-foreground line-through' : ''}>
                Import a bank statement
              </li>
              <li className={matchedCount > 0 ? 'text-muted-foreground line-through' : ''}>
                Review and match transactions
              </li>
              <li>Export your reconciled expenses</li>
            </ol>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
