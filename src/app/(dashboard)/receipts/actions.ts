'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { getFileType } from '@/lib/utils/upload';
import type { ReceiptFormData } from '@/lib/gemini/schemas';
import type { Tables } from '@/types/database';

type Receipt = Tables<'receipts'>;

export async function uploadReceipts(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: 'Not authenticated' };
  }

  const files = formData.getAll('files') as File[];

  if (files.length === 0) {
    return { error: 'No files provided' };
  }

  const uploadedReceipts: Receipt[] = [];

  for (const file of files) {
    const fileType = getFileType(file.type);

    if (!fileType) {
      continue; // Skip invalid files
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
      .from('receipts')
      .upload(path, file, {
        cacheControl: '3600',
        upsert: false,
      });

    if (uploadError) {
      console.error('Upload error:', uploadError);
      continue;
    }

    // Get the file URL
    const { data: { publicUrl } } = supabase.storage
      .from('receipts')
      .getPublicUrl(uploadData.path);

    // Create receipt record
    const { data: receipt, error: insertError } = await supabase
      .from('receipts')
      .insert({
        user_id: user.id,
        source_file_url: publicUrl,
        status: 'pending',
      })
      .select()
      .single();

    if (insertError) {
      console.error('Insert error:', insertError);
      // Try to clean up uploaded file
      await supabase.storage.from('receipts').remove([uploadData.path]);
      continue;
    }

    uploadedReceipts.push(receipt);

    // Trigger AI extraction via Edge Function
    // For now, we'll call it directly - in production this should be async
    try {
      const extractResponse = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/process-receipt`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
          },
          body: JSON.stringify({
            receipt_id: receipt.id,
            file_url: publicUrl,
          }),
        }
      );

      if (!extractResponse.ok) {
        console.error('Extraction failed:', await extractResponse.text());
      }
    } catch (error) {
      console.error('Edge function error:', error);
      // Don't fail the upload, the receipt is created - extraction can be retried
    }
  }

  revalidatePath('/dashboard/receipts');
  return { receipts: uploadedReceipts };
}

export async function updateReceipt(receiptId: string, data: ReceiptFormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: 'Not authenticated' };
  }

  const { error } = await supabase
    .from('receipts')
    .update({
      invoice_date: data.invoice_date || null,
      vendor: data.vendor || null,
      category: data.category || null,
      expense_type: data.expense_type || null,
      description: data.description || null,
      subtotal: data.subtotal || null,
      total_tax: data.total_tax || null,
      gst_hst: data.gst_hst || null,
      pst: data.pst || null,
      total_amount: data.total_amount || null,
      payment_method: data.payment_method || null,
      card_last4: data.card_last4 || null,
      location: data.location || null,
      receipt_id: data.receipt_id || null,
      notes: data.notes || null,
    })
    .eq('id', receiptId)
    .eq('user_id', user.id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath('/dashboard/receipts');
  revalidatePath(`/dashboard/receipts/${receiptId}`);
  return { success: true };
}

export async function deleteReceipt(receiptId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: 'Not authenticated' };
  }

  // Get the receipt to find the file path
  const { data: receipt, error: fetchError } = await supabase
    .from('receipts')
    .select('source_file_url')
    .eq('id', receiptId)
    .eq('user_id', user.id)
    .single();

  if (fetchError) {
    return { error: 'Receipt not found' };
  }

  // Delete the file from storage
  if (receipt.source_file_url) {
    // Extract path from URL
    const url = new URL(receipt.source_file_url);
    const path = url.pathname.split('/receipts/')[1];
    if (path) {
      await supabase.storage.from('receipts').remove([path]);
    }
  }

  // Delete the receipt record
  const { error: deleteError } = await supabase
    .from('receipts')
    .delete()
    .eq('id', receiptId)
    .eq('user_id', user.id);

  if (deleteError) {
    return { error: deleteError.message };
  }

  revalidatePath('/dashboard/receipts');
  return { success: true };
}

export async function retryExtraction(receiptId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: 'Not authenticated' };
  }

  // Get the receipt
  const { data: receipt, error: fetchError } = await supabase
    .from('receipts')
    .select('*')
    .eq('id', receiptId)
    .eq('user_id', user.id)
    .single();

  if (fetchError || !receipt) {
    return { error: 'Receipt not found' };
  }

  // Reset status to pending
  await supabase
    .from('receipts')
    .update({ status: 'pending' })
    .eq('id', receiptId);

  // Trigger extraction again
  try {
    const extractResponse = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/process-receipt`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
        },
        body: JSON.stringify({
          receipt_id: receipt.id,
          file_url: receipt.source_file_url,
        }),
      }
    );

    if (!extractResponse.ok) {
      const errorText = await extractResponse.text();
      console.error('Extraction failed:', errorText);
      return { error: 'Extraction failed' };
    }
  } catch (error) {
    console.error('Edge function error:', error);
    return { error: 'Failed to trigger extraction' };
  }

  revalidatePath('/dashboard/receipts');
  revalidatePath(`/dashboard/receipts/${receiptId}`);
  return { success: true };
}
