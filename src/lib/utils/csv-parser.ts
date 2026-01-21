import { parse } from 'date-fns';

export interface CSVParseResult {
  headers: string[];
  rows: Record<string, string>[];
  rawRows: string[][];
}

export interface ColumnMapping {
  dateColumn: string;
  descriptionColumn: string;
  amountColumn: string;
  dateFormat: string;
  hasSeparateDebitCredit: boolean;
  debitColumn?: string;
  creditColumn?: string;
}

export interface ParsedTransaction {
  date: string;
  description: string;
  amount: number;
  rawData: Record<string, string>;
}

/**
 * Parse CSV content into structured data
 */
export function parseCSV(content: string): CSVParseResult {
  const lines = content.trim().split(/\r?\n/);

  if (lines.length === 0) {
    return { headers: [], rows: [], rawRows: [] };
  }

  // Parse header line
  const headers = parseCSVLine(lines[0]);

  // Parse data rows
  const rawRows: string[][] = [];
  const rows: Record<string, string>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    const values = parseCSVLine(line);
    rawRows.push(values);

    const row: Record<string, string> = {};
    headers.forEach((header, index) => {
      row[header] = values[index] || '';
    });
    rows.push(row);
  }

  return { headers, rows, rawRows };
}

/**
 * Parse a single CSV line, handling quoted fields
 */
function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    const nextChar = line[i + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        // Escaped quote
        current += '"';
        i++;
      } else {
        // Toggle quote mode
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }

  // Push last field
  result.push(current.trim());

  return result;
}

/**
 * Auto-detect column mapping based on header names
 */
export function detectColumnMapping(headers: string[]): Partial<ColumnMapping> {
  const mapping: Partial<ColumnMapping> = {};
  const lowerHeaders = headers.map(h => h.toLowerCase());

  // Date column detection
  const datePatterns = ['date', 'transaction date', 'trans date', 'posting date'];
  for (const pattern of datePatterns) {
    const index = lowerHeaders.findIndex(h => h.includes(pattern));
    if (index !== -1) {
      mapping.dateColumn = headers[index];
      break;
    }
  }

  // Description column detection
  const descPatterns = ['description', 'memo', 'details', 'narrative', 'payee', 'merchant'];
  for (const pattern of descPatterns) {
    const index = lowerHeaders.findIndex(h => h.includes(pattern));
    if (index !== -1) {
      mapping.descriptionColumn = headers[index];
      break;
    }
  }

  // Amount column detection - check for single amount or separate debit/credit
  const debitIndex = lowerHeaders.findIndex(h =>
    h.includes('debit') || h.includes('withdrawal') || h.includes('expense')
  );
  const creditIndex = lowerHeaders.findIndex(h =>
    h.includes('credit') || h.includes('deposit') || h.includes('income')
  );

  if (debitIndex !== -1 && creditIndex !== -1) {
    mapping.hasSeparateDebitCredit = true;
    mapping.debitColumn = headers[debitIndex];
    mapping.creditColumn = headers[creditIndex];
  } else {
    mapping.hasSeparateDebitCredit = false;
    const amountPatterns = ['amount', 'value', 'sum', 'total'];
    for (const pattern of amountPatterns) {
      const index = lowerHeaders.findIndex(h => h.includes(pattern));
      if (index !== -1) {
        mapping.amountColumn = headers[index];
        break;
      }
    }
  }

  return mapping;
}

/**
 * Detect date format from sample values
 */
export function detectDateFormat(samples: string[]): string {
  const formats = [
    { pattern: /^\d{4}-\d{2}-\d{2}$/, format: 'yyyy-MM-dd' },
    { pattern: /^\d{2}\/\d{2}\/\d{4}$/, format: 'MM/dd/yyyy' },
    { pattern: /^\d{2}-\d{2}-\d{4}$/, format: 'MM-dd-yyyy' },
    { pattern: /^\d{2}\/\d{2}\/\d{2}$/, format: 'MM/dd/yy' },
    { pattern: /^\d{1,2}\/\d{1,2}\/\d{4}$/, format: 'M/d/yyyy' },
    { pattern: /^\w{3}\s+\d{1,2},?\s+\d{4}$/, format: 'MMM d, yyyy' },
  ];

  for (const sample of samples) {
    if (!sample) continue;
    for (const { pattern, format } of formats) {
      if (pattern.test(sample.trim())) {
        return format;
      }
    }
  }

  return 'yyyy-MM-dd'; // Default
}

/**
 * Parse amount string to number
 */
export function parseAmount(value: string): number {
  if (!value) return 0;

  // Remove currency symbols and whitespace
  let cleaned = value.replace(/[$€£¥,\s]/g, '');

  // Handle parentheses as negative (accounting notation)
  if (cleaned.startsWith('(') && cleaned.endsWith(')')) {
    cleaned = '-' + cleaned.slice(1, -1);
  }

  const amount = parseFloat(cleaned);
  return isNaN(amount) ? 0 : amount;
}

/**
 * Parse date string using detected or specified format
 */
export function parseDate(value: string, format: string): string {
  try {
    const date = parse(value.trim(), format, new Date());
    if (isNaN(date.getTime())) {
      return '';
    }
    return date.toISOString().split('T')[0];
  } catch {
    return '';
  }
}

/**
 * Apply column mapping to parse transactions from CSV rows
 */
export function applyMapping(
  rows: Record<string, string>[],
  mapping: ColumnMapping
): ParsedTransaction[] {
  return rows.map(row => {
    let amount: number;

    if (mapping.hasSeparateDebitCredit && mapping.debitColumn && mapping.creditColumn) {
      const debit = parseAmount(row[mapping.debitColumn]);
      const credit = parseAmount(row[mapping.creditColumn]);
      // Debits are negative, credits are positive
      amount = credit - debit;
    } else {
      amount = parseAmount(row[mapping.amountColumn]);
    }

    return {
      date: parseDate(row[mapping.dateColumn], mapping.dateFormat),
      description: row[mapping.descriptionColumn] || '',
      amount,
      rawData: row,
    };
  }).filter(tx => tx.date && tx.description);
}

/**
 * Get sample rows for column mapping preview
 */
export function getSampleRows(rows: Record<string, string>[], count = 5): Record<string, string>[] {
  return rows.slice(0, count);
}

/**
 * Validate column mapping completeness
 */
export function validateMapping(mapping: Partial<ColumnMapping>): string[] {
  const errors: string[] = [];

  if (!mapping.dateColumn) {
    errors.push('Date column is required');
  }
  if (!mapping.descriptionColumn) {
    errors.push('Description column is required');
  }
  if (mapping.hasSeparateDebitCredit) {
    if (!mapping.debitColumn) errors.push('Debit column is required');
    if (!mapping.creditColumn) errors.push('Credit column is required');
  } else if (!mapping.amountColumn) {
    errors.push('Amount column is required');
  }

  return errors;
}
