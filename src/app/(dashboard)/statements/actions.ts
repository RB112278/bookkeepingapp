'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { parseCSV, applyMapping, type ColumnMapping } from '@/lib/utils/csv-parser';
import { categorizeTransaction } from '@/lib/utils/categorize';
import type { Tables } from '@/types/database';

type Transaction = Tables<'bank_transactions'>;

export async function uploadStatement(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: 'Not authenticated' };
  }

  const file = formData.get('file') as File;
  if (!file) {
    return { error: 'No file provided' };
  }

  // Generate storage path
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const uuid = crypto.randomUUID();
  const sanitizedFilename = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
  const path = `${user.id}/${year}/${month}/${uuid}_${sanitizedFilename}`;

  // Upload to Supabase Storage
  const { data: uploadData, error: uploadError } = await supabase.storage
    .from('statements')
    .upload(path, file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (uploadError) {
    console.error('Upload error:', uploadError);
    return { error: 'Failed to upload file' };
  }

  // Get the file URL
  const { data: { publicUrl } } = supabase.storage
    .from('statements')
    .getPublicUrl(uploadData.path);

  // Trigger AI extraction via Edge Function
  try {
    const extractResponse = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/process-statement`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
        },
        body: JSON.stringify({
          file_url: publicUrl,
          user_id: user.id,
        }),
      }
    );

    if (!extractResponse.ok) {
      const errorText = await extractResponse.text();
      console.error('Extraction failed:', errorText);
      return { error: 'Failed to extract transactions' };
    }

    const result = await extractResponse.json();

    revalidatePath('/dashboard/statements');
    return {
      success: true,
      transactions: result.transactions || [],
      confidence: result.confidence,
    };
  } catch (error) {
    console.error('Edge function error:', error);
    return { error: 'Failed to process statement' };
  }
}

export async function analyzeCSV(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: 'Not authenticated' };
  }

  const file = formData.get('file') as File;
  if (!file) {
    return { error: 'No file provided' };
  }

  // Read the CSV content
  const content = await file.text();
  const { headers, rows } = parseCSV(content);

  if (headers.length === 0) {
    return { error: 'Invalid CSV file' };
  }

  // Get sample rows for preview
  const sampleRows = rows.slice(0, 10);

  // Try to get AI-suggested mapping
  let suggestedMapping = null;
  try {
    const mapperResponse = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/csv-mapper`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
        },
        body: JSON.stringify({
          headers,
          sample_rows: sampleRows,
        }),
      }
    );

    if (mapperResponse.ok) {
      const mapping = await mapperResponse.json();
      suggestedMapping = {
        dateColumn: mapping.date_column,
        descriptionColumn: mapping.description_column,
        amountColumn: mapping.amount_column,
        dateFormat: mapping.date_format,
        hasSeparateDebitCredit: mapping.has_separate_debit_credit,
        debitColumn: mapping.debit_column,
        creditColumn: mapping.credit_column,
      };
    }
  } catch (error) {
    console.error('CSV mapper error:', error);
    // Continue without AI suggestion
  }

  return {
    success: true,
    headers,
    sampleRows,
    suggestedMapping,
    totalRows: rows.length,
  };
}

export async function importCSVTransactions(
  content: string,
  mapping: ColumnMapping
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: 'Not authenticated' };
  }

  // Parse and apply mapping
  const { rows } = parseCSV(content);
  const parsedTransactions = applyMapping(rows, mapping);

  if (parsedTransactions.length === 0) {
    return { error: 'No valid transactions found' };
  }

  // Prepare transactions for insert with auto-categorization
  const transactionsToInsert = parsedTransactions.map((tx) => ({
    user_id: user.id,
    transaction_date: tx.date,
    description: tx.description,
    amount: tx.amount,
    category: categorizeTransaction(tx.description),
    source: 'csv',
  }));

  // Insert transactions
  const { data: insertedTransactions, error: insertError } = await supabase
    .from('bank_transactions')
    .insert(transactionsToInsert)
    .select();

  if (insertError) {
    console.error('Insert error:', insertError);
    return { error: 'Failed to import transactions' };
  }

  revalidatePath('/dashboard/statements');
  return {
    success: true,
    count: insertedTransactions?.length || 0,
  };
}

export async function updateTransaction(
  transactionId: string,
  updates: Partial<Pick<Transaction, 'category' | 'notes'>>
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: 'Not authenticated' };
  }

  const { error } = await supabase
    .from('bank_transactions')
    .update({
      category: updates.category || null,
      notes: updates.notes || null,
    })
    .eq('id', transactionId)
    .eq('user_id', user.id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath('/dashboard/statements');
  return { success: true };
}

export async function deleteTransaction(transactionId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: 'Not authenticated' };
  }

  const { error } = await supabase
    .from('bank_transactions')
    .delete()
    .eq('id', transactionId)
    .eq('user_id', user.id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath('/dashboard/statements');
  return { success: true };
}

export async function deleteMultipleTransactions(transactionIds: string[]) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: 'Not authenticated' };
  }

  const { error } = await supabase
    .from('bank_transactions')
    .delete()
    .in('id', transactionIds)
    .eq('user_id', user.id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath('/dashboard/statements');
  return { success: true };
}
