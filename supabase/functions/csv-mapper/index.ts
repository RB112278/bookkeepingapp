import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { GoogleGenerativeAI, SchemaType } from "npm:@google/generative-ai@0.21.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

// Response schema for CSV mapping
const csvMappingSchema = {
  type: SchemaType.OBJECT,
  properties: {
    date_column: {
      type: SchemaType.STRING,
      description: "Column name containing transaction date",
    },
    description_column: {
      type: SchemaType.STRING,
      description: "Column name containing transaction description",
    },
    amount_column: {
      type: SchemaType.STRING,
      description: "Column name containing amount (if single column)",
      nullable: true,
    },
    date_format: {
      type: SchemaType.STRING,
      description: "Date format string (e.g., yyyy-MM-dd, MM/dd/yyyy)",
    },
    has_separate_debit_credit: {
      type: SchemaType.BOOLEAN,
      description: "Whether debits and credits are in separate columns",
    },
    debit_column: {
      type: SchemaType.STRING,
      description: "Column name for debits (if separate)",
      nullable: true,
    },
    credit_column: {
      type: SchemaType.STRING,
      description: "Column name for credits (if separate)",
      nullable: true,
    },
    confidence: {
      type: SchemaType.NUMBER,
      description: "Confidence score from 0 to 1",
    },
  },
  required: ["date_column", "description_column", "date_format", "has_separate_debit_credit", "confidence"],
};

const CSV_MAPPING_PROMPT = `Analyze these CSV headers and sample data rows from a bank statement export. Suggest the best column mapping for importing transactions.

Required mappings:
- date_column: Which column contains the transaction date
- description_column: Which column contains the transaction description/memo
- amount_column: Which column contains the amount (if single column for both debits and credits)

Also determine:
- date_format: The date format used (e.g., "yyyy-MM-dd", "MM/dd/yyyy", "dd/MM/yyyy", "M/d/yyyy")
- has_separate_debit_credit: True if debits and credits are in separate columns
- debit_column: Column for debits/withdrawals (if separate)
- credit_column: Column for credits/deposits (if separate)

Provide a confidence score (0-1) based on how clear the column purposes are.

Headers: {headers}

Sample rows:
{sample_rows}`;

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { headers, sample_rows } = await req.json();

    if (!headers || !Array.isArray(headers)) {
      return new Response(
        JSON.stringify({ error: "Missing or invalid headers" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // First, try rule-based detection
    const ruleBasedMapping = detectColumnMapping(headers, sample_rows);

    // If rule-based detection is confident enough, return it
    if (ruleBasedMapping.confidence >= 0.8) {
      return new Response(JSON.stringify(ruleBasedMapping), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Otherwise, use Gemini for more complex analysis
    const geminiApiKey = Deno.env.get("GOOGLE_GEMINI_API_KEY");
    if (!geminiApiKey) {
      // Fall back to rule-based if no API key
      return new Response(JSON.stringify(ruleBasedMapping), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const genAI = new GoogleGenerativeAI(geminiApiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-2.0-flash",
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: csvMappingSchema,
      },
    });

    const prompt = CSV_MAPPING_PROMPT
      .replace("{headers}", JSON.stringify(headers))
      .replace("{sample_rows}", JSON.stringify(sample_rows?.slice(0, 5) || []));

    const result = await model.generateContent(prompt);
    const response = result.response;
    const mappingText = response.text();
    const mapping = JSON.parse(mappingText);

    return new Response(JSON.stringify(mapping), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("CSV mapping error:", error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : "Mapping failed",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});

// Rule-based column detection
function detectColumnMapping(headers: string[], sampleRows?: Record<string, string>[]) {
  const lowerHeaders = headers.map(h => h.toLowerCase());
  const mapping: Record<string, unknown> = {
    date_column: null,
    description_column: null,
    amount_column: null,
    date_format: "yyyy-MM-dd",
    has_separate_debit_credit: false,
    debit_column: null,
    credit_column: null,
    confidence: 0.5,
  };

  let confidenceBoost = 0;

  // Date column detection
  const datePatterns = ["date", "transaction date", "trans date", "posting date", "post date"];
  for (const pattern of datePatterns) {
    const index = lowerHeaders.findIndex(h => h.includes(pattern));
    if (index !== -1) {
      mapping.date_column = headers[index];
      confidenceBoost += 0.15;
      break;
    }
  }

  // Description column detection
  const descPatterns = ["description", "memo", "details", "narrative", "payee", "merchant", "name"];
  for (const pattern of descPatterns) {
    const index = lowerHeaders.findIndex(h => h.includes(pattern));
    if (index !== -1) {
      mapping.description_column = headers[index];
      confidenceBoost += 0.15;
      break;
    }
  }

  // Check for separate debit/credit columns
  const debitIndex = lowerHeaders.findIndex(h =>
    h.includes("debit") || h.includes("withdrawal") || h.includes("expense") || h.includes("money out")
  );
  const creditIndex = lowerHeaders.findIndex(h =>
    h.includes("credit") || h.includes("deposit") || h.includes("income") || h.includes("money in")
  );

  if (debitIndex !== -1 && creditIndex !== -1) {
    mapping.has_separate_debit_credit = true;
    mapping.debit_column = headers[debitIndex];
    mapping.credit_column = headers[creditIndex];
    confidenceBoost += 0.2;
  } else {
    // Single amount column
    const amountPatterns = ["amount", "value", "sum", "total"];
    for (const pattern of amountPatterns) {
      const index = lowerHeaders.findIndex(h => h.includes(pattern));
      if (index !== -1) {
        mapping.amount_column = headers[index];
        confidenceBoost += 0.15;
        break;
      }
    }
  }

  // Try to detect date format from sample data
  if (sampleRows && sampleRows.length > 0 && mapping.date_column) {
    const dateValues = sampleRows
      .slice(0, 5)
      .map(row => row[mapping.date_column as string])
      .filter(Boolean);

    mapping.date_format = detectDateFormat(dateValues);
    confidenceBoost += 0.1;
  }

  mapping.confidence = Math.min(0.95, 0.5 + confidenceBoost);

  return mapping;
}

function detectDateFormat(samples: string[]): string {
  const formats = [
    { pattern: /^\d{4}-\d{2}-\d{2}$/, format: "yyyy-MM-dd" },
    { pattern: /^\d{2}\/\d{2}\/\d{4}$/, format: "MM/dd/yyyy" },
    { pattern: /^\d{2}-\d{2}-\d{4}$/, format: "MM-dd-yyyy" },
    { pattern: /^\d{2}\/\d{2}\/\d{2}$/, format: "MM/dd/yy" },
    { pattern: /^\d{1,2}\/\d{1,2}\/\d{4}$/, format: "M/d/yyyy" },
  ];

  for (const sample of samples) {
    if (!sample) continue;
    for (const { pattern, format } of formats) {
      if (pattern.test(sample.trim())) {
        return format;
      }
    }
  }

  return "yyyy-MM-dd";
}
