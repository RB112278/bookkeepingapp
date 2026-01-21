import { GoogleGenerativeAI, SchemaType, type Schema } from '@google/generative-ai';
import { receiptExtractionSchema } from './schemas';

// Initialize the Gemini client
const genAI = new GoogleGenerativeAI(process.env.GOOGLE_GEMINI_API_KEY || '');

// Schema for structured output
const extractionResponseSchema: Schema = {
  type: SchemaType.OBJECT,
  properties: {
    invoice_date: {
      type: SchemaType.STRING,
      description: 'Date on the receipt in YYYY-MM-DD format',
      nullable: true,
    },
    vendor: {
      type: SchemaType.STRING,
      description: 'Merchant or vendor name',
      nullable: true,
    },
    category: {
      type: SchemaType.STRING,
      description: 'Expense category (e.g., Office Supplies, Travel, Meals, Utilities)',
      nullable: true,
    },
    expense_type: {
      type: SchemaType.STRING,
      description: 'Type of expense (Business or Personal)',
      nullable: true,
    },
    description: {
      type: SchemaType.STRING,
      description: 'Brief description of the purchase',
      nullable: true,
    },
    subtotal: {
      type: SchemaType.NUMBER,
      description: 'Amount before tax',
      nullable: true,
    },
    total_tax: {
      type: SchemaType.NUMBER,
      description: 'Total tax amount',
      nullable: true,
    },
    gst_hst: {
      type: SchemaType.NUMBER,
      description: 'GST/HST amount (Canadian federal tax)',
      nullable: true,
    },
    pst: {
      type: SchemaType.NUMBER,
      description: 'PST amount (Canadian provincial tax)',
      nullable: true,
    },
    total_amount: {
      type: SchemaType.NUMBER,
      description: 'Final total including tax',
      nullable: true,
    },
    payment_method: {
      type: SchemaType.STRING,
      description: 'Payment method used (e.g., Visa, Mastercard, Cash, Debit)',
      nullable: true,
    },
    card_last4: {
      type: SchemaType.STRING,
      description: 'Last 4 digits of payment card if visible',
      nullable: true,
    },
    location: {
      type: SchemaType.STRING,
      description: 'Store or vendor location/address',
      nullable: true,
    },
    receipt_id: {
      type: SchemaType.STRING,
      description: 'Receipt or invoice number if present',
      nullable: true,
    },
    confidence: {
      type: SchemaType.NUMBER,
      description: 'Confidence score from 0 to 1 for the extraction quality',
    },
  },
  required: ['confidence'],
};

export async function extractReceiptData(imageBase64: string, mimeType: string) {
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.0-flash',
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: extractionResponseSchema,
    },
  });

  const prompt = `Analyze this receipt image and extract the following information:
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

  const result = await model.generateContent([
    prompt,
    {
      inlineData: {
        mimeType,
        data: imageBase64,
      },
    },
  ]);

  const response = await result.response;
  const text = response.text();

  try {
    const data = JSON.parse(text);
    return {
      success: true,
      data,
    };
  } catch {
    return {
      success: false,
      error: 'Failed to parse extraction response',
    };
  }
}

export async function extractReceiptDataFromUrl(fileUrl: string) {
  // Fetch the file and convert to base64
  const response = await fetch(fileUrl);
  const arrayBuffer = await response.arrayBuffer();
  const base64 = Buffer.from(arrayBuffer).toString('base64');

  // Determine mime type from URL or content-type header
  const contentType = response.headers.get('content-type') || 'image/jpeg';

  return extractReceiptData(base64, contentType);
}
