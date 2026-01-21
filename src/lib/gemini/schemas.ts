import { z } from 'zod';

// Schema for receipt extraction response from Gemini
export const receiptExtractionSchema = z.object({
  invoice_date: z.string().nullable().optional(),
  vendor: z.string().nullable().optional(),
  category: z.string().nullable().optional(),
  expense_type: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  subtotal: z.number().nullable().optional(),
  total_tax: z.number().nullable().optional(),
  gst_hst: z.number().nullable().optional(),
  pst: z.number().nullable().optional(),
  total_amount: z.number().nullable().optional(),
  payment_method: z.string().nullable().optional(),
  card_last4: z.string().nullable().optional(),
  location: z.string().nullable().optional(),
  receipt_id: z.string().nullable().optional(),
  confidence: z.number().min(0).max(1),
});

export type ReceiptExtractionData = z.infer<typeof receiptExtractionSchema>;

// Schema for validating receipt form data (user edits)
export const receiptFormSchema = z.object({
  invoice_date: z.string().nullable().optional(),
  vendor: z.string().min(1, 'Vendor is required').nullable().optional(),
  category: z.string().nullable().optional(),
  expense_type: z.enum(['Business', 'Personal']).nullable().optional(),
  description: z.string().nullable().optional(),
  subtotal: z.coerce.number().min(0).nullable().optional(),
  total_tax: z.coerce.number().min(0).nullable().optional(),
  gst_hst: z.coerce.number().min(0).nullable().optional(),
  pst: z.coerce.number().min(0).nullable().optional(),
  total_amount: z.coerce.number().min(0).nullable().optional(),
  payment_method: z.string().nullable().optional(),
  card_last4: z.string().max(4).nullable().optional(),
  location: z.string().nullable().optional(),
  receipt_id: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
});

export type ReceiptFormData = z.infer<typeof receiptFormSchema>;

// Schema for bank transaction extraction
export const transactionExtractionSchema = z.object({
  transaction_date: z.string(),
  description: z.string(),
  amount: z.number(),
  category: z.string().nullable().optional(),
});

export type TransactionExtractionData = z.infer<typeof transactionExtractionSchema>;

// Schema for CSV column mapping
export const csvMappingSchema = z.object({
  date_column: z.string(),
  description_column: z.string(),
  amount_column: z.string(),
  date_format: z.string().default('YYYY-MM-DD'),
  has_separate_debit_credit: z.boolean().default(false),
  debit_column: z.string().nullable().optional(),
  credit_column: z.string().nullable().optional(),
  headers: z.array(z.string()),
  sample_rows: z.array(z.record(z.string(), z.string())),
  confidence: z.number().min(0).max(1),
});

export type CSVMappingData = z.infer<typeof csvMappingSchema>;

// Processing status enum matching database
export const processingStatusSchema = z.enum(['pending', 'processed', 'failed']);
export type ProcessingStatus = z.infer<typeof processingStatusSchema>;
