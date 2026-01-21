'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { receiptFormSchema, type ReceiptFormData } from '@/lib/gemini/schemas';
import { EXPENSE_CATEGORIES } from '@/lib/gemini/prompts';
import type { Tables } from '@/types/database';

type Receipt = Tables<'receipts'>;

interface ReceiptEditFormProps {
  receipt: Receipt;
  onSubmit: (data: ReceiptFormData) => Promise<void>;
  isSubmitting?: boolean;
}

export function ReceiptEditForm({
  receipt,
  onSubmit,
  isSubmitting = false,
}: ReceiptEditFormProps) {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isDirty },
  } = useForm<ReceiptFormData>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(receiptFormSchema) as any,
    defaultValues: {
      invoice_date: receipt.invoice_date || '',
      vendor: receipt.vendor || '',
      category: receipt.category || '',
      expense_type: (receipt.expense_type as 'Business' | 'Personal') || null,
      description: receipt.description || '',
      subtotal: receipt.subtotal || null,
      total_tax: receipt.total_tax || null,
      gst_hst: receipt.gst_hst || null,
      pst: receipt.pst || null,
      total_amount: receipt.total_amount || null,
      payment_method: receipt.payment_method || '',
      card_last4: receipt.card_last4 || '',
      location: receipt.location || '',
      receipt_id: receipt.receipt_id || '',
      notes: receipt.notes || '',
    },
  });

  const category = watch('category');
  const expenseType = watch('expense_type');

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <Card>
        <CardHeader>
          <CardTitle>Receipt Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Basic Info */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="vendor">Vendor</Label>
              <Input id="vendor" {...register('vendor')} />
              {errors.vendor && (
                <p className="text-sm text-destructive">{errors.vendor.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="invoice_date">Date</Label>
              <Input id="invoice_date" type="date" {...register('invoice_date')} />
            </div>
          </div>

          {/* Category and Type */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="category">Category</Label>
              <Select
                value={category || ''}
                onValueChange={(value) => setValue('category', value, { shouldDirty: true })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="expense_type">Expense Type</Label>
              <Select
                value={expenseType || ''}
                onValueChange={(value) =>
                  setValue('expense_type', value as 'Business' | 'Personal', {
                    shouldDirty: true,
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Business">Business</SelectItem>
                  <SelectItem value="Personal">Personal</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              {...register('description')}
              placeholder="Brief description of the purchase"
            />
          </div>

          {/* Amounts */}
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="subtotal">Subtotal</Label>
              <Input
                id="subtotal"
                type="number"
                step="0.01"
                {...register('subtotal')}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="total_tax">Total Tax</Label>
              <Input
                id="total_tax"
                type="number"
                step="0.01"
                {...register('total_tax')}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="total_amount">Total Amount</Label>
              <Input
                id="total_amount"
                type="number"
                step="0.01"
                {...register('total_amount')}
              />
            </div>
          </div>

          {/* Canadian Taxes */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="gst_hst">GST/HST</Label>
              <Input
                id="gst_hst"
                type="number"
                step="0.01"
                {...register('gst_hst')}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pst">PST</Label>
              <Input
                id="pst"
                type="number"
                step="0.01"
                {...register('pst')}
              />
            </div>
          </div>

          {/* Payment Info */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="payment_method">Payment Method</Label>
              <Input
                id="payment_method"
                {...register('payment_method')}
                placeholder="e.g., Visa, Mastercard, Cash"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="card_last4">Card Last 4 Digits</Label>
              <Input
                id="card_last4"
                {...register('card_last4')}
                maxLength={4}
                placeholder="1234"
              />
            </div>
          </div>

          {/* Location and Receipt ID */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="location">Location</Label>
              <Input
                id="location"
                {...register('location')}
                placeholder="Store address"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="receipt_id">Receipt Number</Label>
              <Input
                id="receipt_id"
                {...register('receipt_id')}
                placeholder="Invoice/receipt number"
              />
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              {...register('notes')}
              placeholder="Additional notes..."
            />
          </div>
        </CardContent>
        <CardFooter>
          <Button type="submit" disabled={isSubmitting || !isDirty}>
            {isSubmitting ? 'Saving...' : 'Save Changes'}
          </Button>
        </CardFooter>
      </Card>
    </form>
  );
}
