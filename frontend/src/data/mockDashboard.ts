import type { DashboardData } from '@/types/dashboard';

/** For sidebar: list of { value, label } for store dropdown */
export const MOCK_STORE_OPTIONS = [
  { value: '1001', label: '1001 — Downtown Fresh (Austin, TX)' },
  { value: '1002', label: '1002 — Riverside Market (Austin, TX)' },
  { value: '1003', label: '1003 — Hill Country (San Marcos, TX)' },
];

const STORE_LABELS: Record<string, string> = {
  '1001': '1001 — Downtown Fresh (Austin, TX)',
  '1002': '1002 — Riverside Market (Austin, TX)',
  '1003': '1003 — Hill Country (San Marcos, TX)',
};

/** Returns dashboard data that changes with store, date, and lookback params (simulates real API). */
export function getDashboardData(
  storeId: string,
  asOfDate: string,
  lookbackDays: number,
  spoilageDays: number
): DashboardData {
  const storeLabel = STORE_LABELS[storeId] ?? STORE_LABELS['1001'];

  // Vary metrics and recommendations by store and lookback so controls "do something"
  const seed = (storeId.charCodeAt(0) ?? 0) + lookbackDays + spoilageDays + asOfDate.length;
  const skuBase = 900 + (seed % 400);
  const highRisk = storeId === '1001' ? 3 : storeId === '1002' ? 5 : 2;
  const marginRisk = 1800 + (seed % 1200);
  const perishable = 250 + (seed % 150);

  const doFirstByStore: Record<string, DashboardData['doFirst']> = {
    '1001': [
      {
        productId: 4207,
        productName: 'Organic Spinach',
        action: 'Markdown / Transfer / Reduce Replenishment',
        riskScore: 78,
        onHand: 85,
        daysOfSupply: 21,
        marginRiskDollars: 890,
        why: 'perishable, high DOS (21d), slow mover',
      },
      {
        productId: 5102,
        productName: 'Fresh Basil',
        action: 'Markdown / Transfer / Reduce Replenishment',
        riskScore: 76,
        onHand: 42,
        daysOfSupply: 18,
        marginRiskDollars: 320,
        why: 'perishable, recent spoil/shrink (12 units/90d)',
      },
    ],
    '1002': [
      {
        productId: 8801,
        productName: 'Mixed Greens 5oz',
        action: 'Markdown / Transfer / Reduce Replenishment',
        riskScore: 82,
        onHand: 120,
        daysOfSupply: 28,
        marginRiskDollars: 540,
        why: 'perishable, high DOS (28d), slow mover',
      },
      {
        productId: 6602,
        productName: 'Cherry Tomatoes',
        action: 'Reduce Replenishment',
        riskScore: 75,
        onHand: 65,
        daysOfSupply: 14,
        marginRiskDollars: 210,
        why: 'perishable, high DOS (14d)',
      },
    ],
    '1003': [
      {
        productId: 3301,
        productName: 'Greek Yogurt 32oz',
        action: 'Monitor + Adjust Order',
        riskScore: 71,
        onHand: 90,
        daysOfSupply: 12,
        marginRiskDollars: 380,
        why: 'perishable, high DOS (12d)',
      },
    ],
  };

  const thenMonitorByStore: Record<string, DashboardData['thenMonitor']> = {
    '1001': [
      {
        productId: 3301,
        productName: 'Greek Yogurt 32oz',
        action: 'Monitor + Adjust Order',
        riskScore: 68,
        onHand: 120,
        daysOfSupply: 14,
        marginRiskDollars: 410,
        why: 'perishable, high DOS (14d)',
      },
    ],
    '1002': [
      {
        productId: 4207,
        productName: 'Organic Spinach',
        action: 'Monitor + Adjust Order',
        riskScore: 62,
        onHand: 45,
        daysOfSupply: 10,
        marginRiskDollars: 180,
        why: 'perishable',
      },
    ],
    '1003': [
      {
        productId: 5102,
        productName: 'Fresh Basil',
        action: 'Keep Watching',
        riskScore: 58,
        onHand: 28,
        daysOfSupply: 8,
        marginRiskDollars: 95,
        why: 'perishable',
      },
    ],
  };

  const transferByStore: Record<string, DashboardData['transferSuggestions']> = {
    '1001': [
      { productName: 'Organic Spinach', fromStore: 1001, toStore: 1003, suggestUnits: 25 },
    ],
    '1002': [
      { productName: 'Mixed Greens 5oz', fromStore: 1002, toStore: 1001, suggestUnits: 40 },
      { productName: 'Cherry Tomatoes', fromStore: 1002, toStore: 1003, suggestUnits: 20 },
    ],
    '1003': [],
  };

  const primaryAction =
    storeId === '1001'
      ? 'run a markdown or short-term promotion and cut back replenishment for this item'
      : storeId === '1002'
        ? 'create a transfer to store 1001 (low days-of-supply there) and trim upcoming orders'
        : 'monitor this item over the next week and bias orders slightly downward if sales stay soft';

  const suggestion = `For ${storeLabel} on ${asOfDate}, your most at-risk item is perishable ${doFirstByStore[storeId]?.[0]?.productId ?? 4207} – ${doFirstByStore[storeId]?.[0]?.productName ?? 'Organic Spinach'}, with about ${doFirstByStore[storeId]?.[0]?.onHand ?? 85} units on hand and roughly ${doFirstByStore[storeId]?.[0]?.daysOfSupply ?? 21} days of supply (risk score ${doFirstByStore[storeId]?.[0]?.riskScore ?? 78}, high risk; why: ${doFirstByStore[storeId]?.[0]?.why ?? 'perishable, high DOS'}). Start today by **${primaryAction}**. In total you have ${highRisk} high-risk and ${highRisk + 2} watch-list SKUs; after this item, work through the remaining high-risk items in the list below. Across all SKUs, about $${marginRisk.toLocaleString()} of margin is currently at risk from potential spoilage or overstock. These recommendations are based on the last ${lookbackDays} days of sales and ${spoilageDays} days of spoilage/shrink history for this store.`;

  const oneLiner =
    storeId === '1001'
      ? 'Top risk: Organic Spinach — run a markdown and cut replenishment.'
      : storeId === '1002'
        ? 'Top risk: Mixed Greens — transfer to store 1001 and trim orders.'
        : 'Top risk: Greek Yogurt — monitor and bias orders down.';

  const riskDrivers = {
    daysOfSupply: 45,
    velocity: 25,
    spoilageHistory: 20,
    perishability: 10,
  };

  const atRiskCategories: { category: string; marginAtRisk: number }[] =
    storeId === '1001'
      ? [
          { category: 'Produce', marginAtRisk: 890 },
          { category: 'Dairy', marginAtRisk: 410 },
          { category: 'Bakery', marginAtRisk: 320 },
        ]
      : storeId === '1002'
        ? [
            { category: 'Produce', marginAtRisk: 540 },
            { category: 'Dairy', marginAtRisk: 210 },
            { category: 'Deli', marginAtRisk: 180 },
          ]
        : [
            { category: 'Dairy', marginAtRisk: 380 },
            { category: 'Produce', marginAtRisk: 95 },
          ];

  const skusApproachingExpiry = storeId === '1001' ? 3 : storeId === '1002' ? 7 : 1;
  const riskTrend: 'up' | 'down' | 'flat' = storeId === '1001' ? 'up' : storeId === '1002' ? 'flat' : 'down';

  return {
    storeLabel,
    asOfDate,
    lookbackDays,
    spoilageDays,
    insightOneLiner: oneLiner,
    suggestion,
    snapshot: {
      skuCount: skuBase,
      highRiskCount: highRisk,
      marginAtRiskDollars: marginRisk,
      perishableCount: perishable,
    },
    doFirst: doFirstByStore[storeId] ?? doFirstByStore['1001'],
    thenMonitor: thenMonitorByStore[storeId] ?? thenMonitorByStore['1001'],
    transferSuggestions: transferByStore[storeId] ?? transferByStore['1001'],
    riskDrivers,
    atRiskCategories,
    skusApproachingExpiry,
    riskTrend,
  };
}

/** Legacy: single static dataset (use getDashboardData for dynamic behavior). */
export const MOCK_DASHBOARD: DashboardData = getDashboardData('1001', '2025-02-25', 28, 90);
