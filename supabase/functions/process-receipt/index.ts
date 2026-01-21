import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { GoogleGenerativeAI, SchemaType } from "npm:@google/generative-ai@0.21.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

// Gemini response schema for structured output
const extractionResponseSchema = {
  type: SchemaType.OBJECT,
  properties: {
    invoice_date: {
      type: SchemaType.STRING,
      description: "Invoice date in YYYY-MM-DD format",
      nullable: true,
    },
    vendor: {
      type: SchemaType.STRING,
      description: "Vendor/merchant name",
      nullable: true,
    },
    category: {
      type: SchemaType.STRING,
      description: "Expense category",
      nullable: true,
    },
    expense_type: {
      type: SchemaType.STRING,
      description: "Type of expense (e.g., office supplies, travel)",
      nullable: true,
    },
    description: {
      type: SchemaType.STRING,
      description: "Brief description of items/services",
      nullable: true,
    },
    subtotal: {
      type: SchemaType.NUMBER,
      description: "Subtotal before tax",
      nullable: true,
    },
    total_tax: {
      type: SchemaType.NUMBER,
      description: "Total tax amount",
      nullable: true,
    },
    gst_hst: {
      type: SchemaType.NUMBER,
      description: "GST/HST amount (Canadian tax)",
      nullable: true,
    },
    pst: {
      type: SchemaType.NUMBER,
      description: "PST amount (Provincial Sales Tax)",
      nullable: true,
    },
    total_amount: {
      type: SchemaType.NUMBER,
      description: "Total amount including tax",
      nullable: true,
    },
    payment_method: {
      type: SchemaType.STRING,
      description: "Payment method used",
      nullable: true,
    },
    card_last4: {
      type: SchemaType.STRING,
      description: "Last 4 digits of card if visible",
      nullable: true,
    },
    location: {
      type: SchemaType.STRING,
      description: "Store location or address",
      nullable: true,
    },
    receipt_id: {
      type: SchemaType.STRING,
      description: "Receipt/transaction ID from the receipt",
      nullable: true,
    },
    confidence: {
      type: SchemaType.NUMBER,
      description: "Confidence score from 0 to 1",
    },
  },
  required: ["confidence"],
};

const EXTRACTION_PROMPT = `You are an expert receipt data extractor. Analyze this receipt image and extract all relevant information.

Extract the following fields if present:
- invoice_date: The date of the transaction (format as YYYY-MM-DD)
- vendor: The name of the store/merchant
- category: Categorize as one of: Groceries, Dining, Transportation, Office Supplies, Travel, Entertainment, Utilities, Healthcare, Professional Services, Other
- expense_type: More specific type (e.g., "Business Lunch", "Office Equipment")
- description: Brief description of items purchased
- subtotal: Amount before tax
- total_tax: Total tax amount
- gst_hst: GST/HST tax amount specifically (Canadian)
- pst: PST tax amount specifically (Canadian Provincial)
- total_amount: Final total including tax
- payment_method: How it was paid (Cash, Credit Card, Debit Card, etc.)
- card_last4: Last 4 digits of card if visible
- location: Store address or location
- receipt_id: Transaction/receipt number

Be precise with numbers. If a field is not visible or unclear, set it to null.
Set confidence between 0 and 1 based on image quality and extraction certainty.`;

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { receipt_id, file_url } = await req.json();

    if (!receipt_id || !file_url) {
      return new Response(
        JSON.stringify({ error: "Missing receipt_id or file_url" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Initialize Supabase client with service role
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Update status to processing
    await supabase
      .from("receipts")
      .update({ status: "processing" })
      .eq("id", receipt_id);

    // Fetch the file
    const fileResponse = await fetch(file_url);
    if (!fileResponse.ok) {
      throw new Error(`Failed to fetch file: ${fileResponse.statusText}`);
    }

    const fileBuffer = await fileResponse.arrayBuffer();
    const base64Data = btoa(
      String.fromCharCode(...new Uint8Array(fileBuffer))
    );

    // Determine MIME type from URL
    const extension = file_url.split(".").pop()?.toLowerCase();
    const mimeTypeMap: Record<string, string> = {
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      png: "image/png",
      webp: "image/webp",
      heic: "image/heic",
      pdf: "application/pdf",
    };
    const mimeType = mimeTypeMap[extension || ""] || "image/jpeg";

    // Initialize Gemini
    const geminiApiKey = Deno.env.get("GOOGLE_GEMINI_API_KEY");
    if (!geminiApiKey) {
      throw new Error("GOOGLE_GEMINI_API_KEY not configured");
    }

    const genAI = new GoogleGenerativeAI(geminiApiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-2.0-flash",
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: extractionResponseSchema,
      },
    });

    // Extract data using Gemini
    const result = await model.generateContent([
      {
        inlineData: {
          mimeType,
          data: base64Data,
        },
      },
      { text: EXTRACTION_PROMPT },
    ]);

    const response = result.response;
    const extractedText = response.text();
    const extractedData = JSON.parse(extractedText);

    // Update receipt with extracted data
    const { error: updateError } = await supabase
      .from("receipts")
      .update({
        invoice_date: extractedData.invoice_date || null,
        vendor: extractedData.vendor || null,
        category: extractedData.category || null,
        expense_type: extractedData.expense_type || null,
        description: extractedData.description || null,
        subtotal: extractedData.subtotal || null,
        total_tax: extractedData.total_tax || null,
        gst_hst: extractedData.gst_hst || null,
        pst: extractedData.pst || null,
        total_amount: extractedData.total_amount || null,
        payment_method: extractedData.payment_method || null,
        card_last4: extractedData.card_last4 || null,
        location: extractedData.location || null,
        receipt_id: extractedData.receipt_id || null,
        extraction_confidence: extractedData.confidence || null,
        status: "processed",
      })
      .eq("id", receipt_id);

    if (updateError) {
      throw new Error(`Failed to update receipt: ${updateError.message}`);
    }

    return new Response(
      JSON.stringify({
        success: true,
        receipt_id,
        extracted: extractedData,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Processing error:", error);

    // Try to update status to failed
    try {
      const { receipt_id } = await req.clone().json();
      if (receipt_id) {
        const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
        const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
        const supabase = createClient(supabaseUrl, supabaseServiceKey);
        await supabase
          .from("receipts")
          .update({ status: "failed" })
          .eq("id", receipt_id);
      }
    } catch {
      // Ignore errors when trying to update status
    }

    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : "Processing failed",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
