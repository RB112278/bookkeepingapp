// Receipt extraction prompt templates

export const RECEIPT_EXTRACTION_PROMPT = `Analyze this receipt image and extract the following information:
- Invoice/receipt date
- Vendor/merchant name
- Expense category (Office Supplies, Travel, Meals & Entertainment, Utilities, Software, Hardware, Professional Services, Other)
- Expense type (Business or Personal)
- Brief description of purchase
- Subtotal (before tax)
- Tax amounts (total tax, GST/HST, PST if applicable - this is for Canadian receipts)
- Total amount
- Payment method and last 4 digits of card if visible
- Store location/address
- Receipt/invoice number

Extract all visible information. If a field is not visible or unclear, leave it null.
For amounts, extract the numeric value only (no currency symbols).
For dates, use YYYY-MM-DD format.
Provide a confidence score (0-1) based on image quality and how much information you could extract.`;

export const BANK_STATEMENT_EXTRACTION_PROMPT = `Analyze this bank statement image/PDF and extract all transactions.

For each transaction, extract:
- Transaction date (YYYY-MM-DD format)
- Description/merchant name
- Amount (negative for debits/expenses, positive for credits/deposits)
- Category if identifiable from description

Return an array of transactions. If the image quality is poor or text is unclear, still attempt to extract what you can.`;

export const CSV_COLUMN_MAPPING_PROMPT = `Analyze these CSV headers and sample data rows to suggest column mappings for a bank transaction import.

Required fields to map:
- date_column: Which column contains the transaction date
- description_column: Which column contains the transaction description
- amount_column: Which column contains the transaction amount

Also determine:
- date_format: The date format used (e.g., "MM/DD/YYYY", "YYYY-MM-DD", "DD/MM/YYYY")
- Whether amounts are in a single column (positive/negative) or separate debit/credit columns

Provide a confidence score (0-1) for your suggested mapping.`;

// Category mapping for auto-categorization
export const EXPENSE_CATEGORIES = [
  'Office Supplies',
  'Travel',
  'Meals & Entertainment',
  'Utilities',
  'Software & Subscriptions',
  'Hardware & Equipment',
  'Professional Services',
  'Marketing & Advertising',
  'Insurance',
  'Rent & Facilities',
  'Transportation',
  'Communication',
  'Bank Fees',
  'Other',
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

// Common vendor to category mappings
export const VENDOR_CATEGORY_MAP: Record<string, ExpenseCategory> = {
  // Office supplies
  staples: 'Office Supplies',
  'office depot': 'Office Supplies',
  'bureau en gros': 'Office Supplies',

  // Software
  github: 'Software & Subscriptions',
  slack: 'Software & Subscriptions',
  zoom: 'Software & Subscriptions',
  adobe: 'Software & Subscriptions',
  microsoft: 'Software & Subscriptions',
  google: 'Software & Subscriptions',
  aws: 'Software & Subscriptions',

  // Travel
  'air canada': 'Travel',
  westjet: 'Travel',
  'united airlines': 'Travel',
  delta: 'Travel',
  expedia: 'Travel',
  'booking.com': 'Travel',
  airbnb: 'Travel',
  marriott: 'Travel',
  hilton: 'Travel',
  uber: 'Transportation',
  lyft: 'Transportation',

  // Meals
  'uber eats': 'Meals & Entertainment',
  doordash: 'Meals & Entertainment',
  skip: 'Meals & Entertainment',
  starbucks: 'Meals & Entertainment',
  'tim hortons': 'Meals & Entertainment',
  mcdonalds: 'Meals & Entertainment',

  // Utilities
  hydro: 'Utilities',
  'bell canada': 'Communication',
  rogers: 'Communication',
  telus: 'Communication',
  shaw: 'Communication',

  // Hardware
  apple: 'Hardware & Equipment',
  'best buy': 'Hardware & Equipment',
  amazon: 'Other', // Could be anything
};

export function suggestCategory(vendor: string | null, description: string | null): ExpenseCategory {
  const searchText = `${vendor || ''} ${description || ''}`.toLowerCase();

  for (const [keyword, category] of Object.entries(VENDOR_CATEGORY_MAP)) {
    if (searchText.includes(keyword)) {
      return category;
    }
  }

  return 'Other';
}
