import { EXPENSE_CATEGORIES, type ExpenseCategory } from '@/lib/gemini/prompts';

// Enhanced keyword-based categorization rules
const CATEGORY_RULES: Record<ExpenseCategory, string[]> = {
  'Office Supplies': [
    'staples', 'office depot', 'bureau en gros', 'officemax',
    'paper', 'pens', 'ink', 'toner', 'printer',
  ],
  'Travel': [
    'air canada', 'westjet', 'united', 'delta', 'american airlines',
    'expedia', 'booking.com', 'hotels.com', 'airbnb', 'vrbo',
    'marriott', 'hilton', 'hyatt', 'holiday inn', 'best western',
    'hertz', 'avis', 'enterprise', 'budget rent', 'national car',
    'airline', 'flight', 'hotel', 'motel', 'lodging',
  ],
  'Meals & Entertainment': [
    'restaurant', 'cafe', 'coffee', 'starbucks', 'tim hortons',
    'mcdonalds', 'burger', 'pizza', 'subway', 'wendys',
    'uber eats', 'doordash', 'skip the dishes', 'grubhub',
    'netflix', 'spotify', 'disney+', 'hulu', 'prime video',
    'movie', 'theatre', 'concert', 'ticket',
  ],
  'Utilities': [
    'hydro', 'electric', 'power', 'gas', 'water',
    'utility', 'energy', 'enbridge', 'fortis',
  ],
  'Software & Subscriptions': [
    'github', 'gitlab', 'bitbucket', 'azure devops',
    'slack', 'zoom', 'teams', 'webex', 'google meet',
    'adobe', 'microsoft', 'office 365', 'google workspace',
    'aws', 'azure', 'gcp', 'digitalocean', 'heroku', 'vercel',
    'dropbox', 'box', 'icloud', 'onedrive',
    'notion', 'asana', 'monday', 'jira', 'trello',
    'subscription', 'saas', 'software', 'app store', 'play store',
  ],
  'Hardware & Equipment': [
    'apple', 'best buy', 'canada computers', 'newegg',
    'computer', 'laptop', 'monitor', 'keyboard', 'mouse',
    'phone', 'tablet', 'ipad', 'iphone', 'macbook',
    'equipment', 'electronics', 'device',
  ],
  'Professional Services': [
    'lawyer', 'legal', 'attorney', 'law firm',
    'accountant', 'accounting', 'cpa', 'bookkeep',
    'consultant', 'consulting', 'advisory',
    'payroll', 'adp', 'paychex',
  ],
  'Marketing & Advertising': [
    'google ads', 'facebook ads', 'linkedin ads', 'twitter ads',
    'meta', 'advertising', 'marketing', 'promotion',
    'mailchimp', 'hubspot', 'salesforce',
    'print', 'billboard', 'media', 'campaign',
  ],
  'Insurance': [
    'insurance', 'geico', 'state farm', 'allstate',
    'manulife', 'sun life', 'great west',
    'coverage', 'premium', 'policy',
  ],
  'Rent & Facilities': [
    'rent', 'lease', 'property', 'real estate',
    'office space', 'coworking', 'wework', 'regus',
    'maintenance', 'cleaning', 'janitorial',
    'security', 'alarm', 'adt',
  ],
  'Transportation': [
    'uber', 'lyft', 'taxi', 'cab',
    'gas station', 'shell', 'esso', 'petro canada', 'chevron',
    'parking', 'transit', 'bus', 'subway', 'metro',
    'toll', 'highway', 'bridge',
  ],
  'Communication': [
    'bell', 'rogers', 'telus', 'shaw', 'fido', 'koodo',
    'verizon', 'at&t', 't-mobile', 'sprint',
    'phone', 'mobile', 'wireless', 'internet', 'broadband',
    'telecom', 'communication',
  ],
  'Bank Fees': [
    'bank fee', 'service charge', 'monthly fee', 'account fee',
    'wire transfer', 'nsf', 'overdraft', 'interest charge',
    'atm fee', 'foreign transaction',
  ],
  'Other': [], // Catch-all
};

/**
 * Auto-categorize a transaction based on its description
 */
export function categorizeTransaction(description: string | null): ExpenseCategory {
  if (!description) return 'Other';

  const lowerDesc = description.toLowerCase();

  // Check each category's keywords
  for (const [category, keywords] of Object.entries(CATEGORY_RULES)) {
    if (category === 'Other') continue; // Skip the catch-all

    for (const keyword of keywords) {
      if (lowerDesc.includes(keyword.toLowerCase())) {
        return category as ExpenseCategory;
      }
    }
  }

  return 'Other';
}

/**
 * Get confidence score for a category suggestion
 */
export function getCategoryConfidence(description: string | null, category: ExpenseCategory): number {
  if (!description || category === 'Other') return 0.5;

  const lowerDesc = description.toLowerCase();
  const keywords = CATEGORY_RULES[category];

  if (!keywords || keywords.length === 0) return 0.5;

  // Count matching keywords
  let matches = 0;
  for (const keyword of keywords) {
    if (lowerDesc.includes(keyword.toLowerCase())) {
      matches++;
    }
  }

  // More matches = higher confidence
  if (matches >= 3) return 0.95;
  if (matches >= 2) return 0.85;
  if (matches >= 1) return 0.75;

  return 0.5;
}

/**
 * Suggest top categories for a description
 */
export function suggestCategories(
  description: string | null,
  limit = 3
): Array<{ category: ExpenseCategory; confidence: number }> {
  if (!description) {
    return [{ category: 'Other', confidence: 0.5 }];
  }

  const lowerDesc = description.toLowerCase();
  const scores: Array<{ category: ExpenseCategory; score: number }> = [];

  for (const [category, keywords] of Object.entries(CATEGORY_RULES)) {
    if (category === 'Other') continue;

    let score = 0;
    for (const keyword of keywords) {
      if (lowerDesc.includes(keyword.toLowerCase())) {
        // Longer keyword matches are worth more
        score += keyword.length;
      }
    }

    if (score > 0) {
      scores.push({ category: category as ExpenseCategory, score });
    }
  }

  // Sort by score descending
  scores.sort((a, b) => b.score - a.score);

  // Convert to confidence and limit results
  const results = scores.slice(0, limit).map(({ category, score }) => ({
    category,
    confidence: Math.min(0.95, 0.5 + score * 0.05),
  }));

  // Always include 'Other' if we don't have enough results
  if (results.length === 0) {
    results.push({ category: 'Other', confidence: 0.5 });
  }

  return results;
}

/**
 * Batch categorize multiple transactions
 */
export function categorizeTransactions(
  transactions: Array<{ description: string | null }>
): Map<number, ExpenseCategory> {
  const results = new Map<number, ExpenseCategory>();

  transactions.forEach((tx, index) => {
    results.set(index, categorizeTransaction(tx.description));
  });

  return results;
}
