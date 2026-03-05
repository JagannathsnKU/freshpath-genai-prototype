// Dashboard data shapes (mirrors Streamlit app logic for when we connect an API later)

export interface PriorityItem {
  productId: number;
  productName: string;
  action: string;
  riskScore: number;
  onHand: number;
  daysOfSupply: number;
  marginRiskDollars: number;
  why: string;
}

export interface StoreSnapshot {
  skuCount: number;
  highRiskCount: number;
  marginAtRiskDollars: number;
  perishableCount: number;
}

/** Risk score contribution by factor (0–100 each) */
export interface RiskDrivers {
  daysOfSupply: number;
  velocity: number;
  spoilageHistory: number;
  perishability: number;
}

/** Margin at risk by category */
export interface CategoryAtRisk {
  category: string;
  marginAtRisk: number;
}

export interface DashboardData {
  storeLabel: string;
  asOfDate: string;
  lookbackDays: number;
  spoilageDays: number;
  /** Short one-line summary of the top insight */
  insightOneLiner?: string;
  suggestion: string;
  snapshot: StoreSnapshot;
  doFirst: PriorityItem[];
  thenMonitor: PriorityItem[];
  transferSuggestions?: { productName: string; fromStore: number; toStore: number; suggestUnits: number }[];
  /** How risk score is weighted (for transparency) */
  riskDrivers?: RiskDrivers;
  /** Margin at risk by category */
  atRiskCategories?: CategoryAtRisk[];
  /** SKUs with &lt;7 days supply (urgent perishables) */
  skusApproachingExpiry?: number;
  /** Risk vs previous period: 'up' | 'down' | 'flat' */
  riskTrend?: 'up' | 'down' | 'flat';
}
