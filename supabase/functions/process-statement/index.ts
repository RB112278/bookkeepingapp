import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { GoogleGenerativeAI, SchemaType } from "npm:@google/generative-ai@0.21.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

// Schema for extracted transactions
const transactionSchema = {
  type: SchemaType.OBJECT,
  properties: {
    transaction_date: {
      type: SchemaType.STRING,
      description: "Transaction date in YYYY-MM-DD format",
    },
    description: {
      type: SchemaType.STRING,
      description: "Transaction description or merchant name",
    },
    amount: {
      type: SchemaType.NUMBER,
      description: "Transaction amount (negative for debits, positive for credits)",
    },
    category: {
      type: SchemaType.STRING,
      description: "Suggested category based on description",
      nullable: true,
    },
  },
  required: ["transaction_date", "description", "amount"],
};

const extractionResponseSchema = {
  type: SchemaType.OBJECT,
  properties: {
    transactions: {
      type: SchemaType.ARRAY,
      items: transactionSchema,
      description: "List of extracted transactions",
    },
    statement_period: {
      type: SchemaType.STRING,
      description: "Statement period (e.g., 'January 2024')",
      nullable: true,
    },
    account_type: {
      type: SchemaType.STRING,
      description: "Type of account (e.g., 'Checking', 'Savings', 'Credit Card')",
      nullable: true,
    },
    confidence: {
      type: SchemaType.NUMBER,
      description: "Confidence score from 0 to 1",
    },
  },
  required: ["transactions", "confidence"],
};

const EXTRACTION_PROMPT = `Analyze this bank statement image/PDF and extract all transactions.

For each transaction, extract:
- transaction_date: The date of the transaction (format as YYYY-MM-DD)
- description: The transaction description, merchant name, or payee
- amount: The transaction amount (use NEGATIVE for debits/withdrawals/expenses, POSITIVE for credits/deposits)
- category: Suggest a category (Groceries, Dining, Transportation, Utilities, Shopping, Transfer, ATM, Fee, Income, Other)

Also extract if visible:
- statement_period: The period covered by this statement
- account_type: Type of account (Checking, Savings, Credit Card, etc.)

Be thorough and extract ALL transactions visible in the statement.
For amounts, be careful to distinguish between debits (negative) and credits (positive).
Set confidence based on image quality and how clearly you can read the transactions.`;

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { statement_id, file_url, user_id } = await req.json();

    if (!file_url) {
      return new Response(
        JSON.stringify({ error: "Missing file_url" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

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

    // Extract transactions using Gemini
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

    // Insert transactions into database if user_id provided
    if (user_id && extractedData.transactions?.length > 0) {
      const transactionsToInsert = extractedData.transactions.map((tx: {
        transaction_date: string;
        description: string;
        amount: number;
        category?: string;
      }) => ({
        user_id,
        transaction_date: tx.transaction_date,
        description: tx.description,
        amount: tx.amount,
        category: tx.category || null,
        source: 'statement',
        status: 'pending',
      }));

      const { error: insertError } = await supabase
        .from("bank_transactions")
        .insert(transactionsToInsert);

      if (insertError) {
        console.error("Failed to insert transactions:", insertError);
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        ...extractedData,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Statement processing error:", error);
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
