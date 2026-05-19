export interface Scheme {
  schemeCode: number;
  schemeName: string;
}

export type FundCategory = 
  | 'All Equity' 
  | 'Large Cap' 
  | 'Mid Cap' 
  | 'Small Cap' 
  | 'Flexi Cap' 
  | 'ELSS' 
  | 'Index' 
  | 'Debt' 
  | 'Hybrid' 
  | 'Other';

const DEBT_KEYWORDS = ['liquid', 'overnight', 'ultra short', 'low duration', 'money market', 'floater', 'debt', 'bond', 'gilt', 'income'];
const EQUITY_KEYWORDS = ['equity', 'index', 'nifty', 'sensex', 'large cap', 'mid cap', 'small cap', 'flexi cap', 'multi cap', 'elss', 'tax saver', 'focused', 'value', 'contra', 'dividend yield'];
const NON_GROWTH_KEYWORDS = ['idcw', 'dividend', 'payout', 'reinvestment', 'bonus', 'weekly', 'daily', 'monthly', 'quarterly', 'half yearly', 'fortnightly'];

/**
 * Filter out non-direct or non-growth funds.
 */
export function isDirectGrowth(schemeName: string): boolean {
  const name = schemeName.toLowerCase();
  
  // Must be direct and growth (often implicit if not IDCW, but explicit checking is safer)
  // Many Indian AMCs use "Direct" or "Dir" and "Growth" or "Gr"
  if (!name.includes('direct') && !name.includes('dir')) return false;
  
  // Filter out IDCW and dividend variants
  const isNonGrowth = NON_GROWTH_KEYWORDS.some(kw => name.includes(kw));
  if (isNonGrowth) return false;

  return true;
}

/**
 * Categorize a fund based on its name.
 */
export function categorizeFund(schemeName: string): FundCategory {
  const name = schemeName.toLowerCase();

  if (name.includes('index') || name.includes('nifty') || name.includes('sensex')) {
    return 'Index';
  }
  
  if (name.includes('elss') || name.includes('tax saver')) {
    return 'ELSS';
  }

  if (name.includes('small cap') || name.includes('smallcap')) {
    return 'Small Cap';
  }

  if (name.includes('mid cap') || name.includes('midcap')) {
    return 'Mid Cap';
  }

  if (name.includes('large cap') || name.includes('largecap')) {
    return 'Large Cap';
  }

  if (name.includes('flexi cap') || name.includes('flexicap') || name.includes('multi cap') || name.includes('multicap')) {
    return 'Flexi Cap';
  }

  if (name.includes('hybrid') || name.includes('balanced')) {
    return 'Hybrid';
  }

  const isDebt = DEBT_KEYWORDS.some(kw => name.includes(kw));
  if (isDebt) {
    return 'Debt';
  }

  const isEquity = EQUITY_KEYWORDS.some(kw => name.includes(kw));
  if (isEquity) {
    return 'All Equity';
  }

  return 'Other';
}

/**
 * Clean up the scheme name to remove repetitive words like "Direct", "Plan", "Growth", "Option"
 * to make UI display cleaner.
 */
export function cleanSchemeName(schemeName: string): string {
  return schemeName
    .replace(/\b(Direct|Regular|Dir|Reg)\b/gi, '')
    .replace(/\b(Plan|Option)\b/gi, '')
    .replace(/\b(Growth|Gr)\b/gi, '')
    .replace(/\s+/g, ' ')
    .replace(/-\s*$/, '')
    .trim();
}
