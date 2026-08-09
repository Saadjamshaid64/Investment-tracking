/**
 * Portfolio domain model: row types, holding math (average-cost basis)
 * and the timeline aggregation used by the dashboard chart.
 */
import type { Category, Period } from "./calculations";

export interface Asset {
  id: string;
  user_id: string;
  category: Category;
  name: string;
  symbol: string | null;
  country: string | null;
  custom_category: string | null;
  notes: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  asset_id: string;
  type: "buy" | "sell";
  quantity: string | number;
  price_per_unit: string | number;
  total_amount: string | number;
  transaction_date: string;
  notes: string | null;
}

export interface PriceSnapshot {
  asset_id: string;
  current_price: string | number;
  recorded_at: string;
}

export interface AssetPortfolioData {
  asset: Asset;
  totalInvested: number;
  quantityHeld: number;
  currentPricePerUnit: number;
  currentValue: number;
  profitLoss: number;
  profitLossPercent: number;
  transactionCount: number;
}

export interface Bucket {
  invested: number;
  currentValue: number;
  profitLoss: number;
}

export interface PortfolioSummary {
  summary: {
    totalInvested: number;
    totalCurrentValue: number;
    totalProfitLoss: number;
    totalProfitLossPercent: number;
  };
  assets: AssetPortfolioData[];
  byCategory: Record<string, Bucket>;
  byCountry: Record<string, Bucket>;
}

export interface HistoryPoint {
  date: string;
  invested: number;
  value: number;
}

const num = (v: string | number | null | undefined) => (v == null ? 0 : parseFloat(String(v)));

export function buildPortfolio(
  assets: Asset[],
  transactions: Transaction[],
  prices: PriceSnapshot[],
): PortfolioSummary {
  const latestPrice = new Map<string, number>();
  for (const p of prices) {
    if (!latestPrice.has(p.asset_id)) latestPrice.set(p.asset_id, num(p.current_price));
  }

  const rows: AssetPortfolioData[] = assets.map((asset) => {
    const txs = transactions
      .filter((t) => t.asset_id === asset.id)
      .sort(
        (a, b) =>
          new Date(a.transaction_date).getTime() - new Date(b.transaction_date).getTime(),
      );

    let totalInvested = 0;
    let quantityHeld = 0;

    for (const t of txs) {
      const qty = num(t.quantity);
      if (t.type === "buy") {
        totalInvested += num(t.total_amount);
        quantityHeld += qty;
      } else {
        const avgCost = quantityHeld > 0 ? totalInvested / quantityHeld : 0;
        totalInvested -= avgCost * qty;
        quantityHeld -= qty;
      }
    }

    totalInvested = Math.max(0, totalInvested);
    quantityHeld = Math.max(0, quantityHeld);

    const currentPricePerUnit = latestPrice.get(asset.id) ?? 0;
    const currentValue = quantityHeld * currentPricePerUnit;
    const profitLoss = currentValue - totalInvested;
    const profitLossPercent = totalInvested > 0 ? (profitLoss / totalInvested) * 100 : 0;

    return {
      asset,
      totalInvested,
      quantityHeld,
      currentPricePerUnit,
      currentValue,
      profitLoss,
      profitLossPercent,
      transactionCount: txs.length,
    };
  });

  const byCategory: Record<string, Bucket> = {};
  const byCountry: Record<string, Bucket> = {};

  const add = (map: Record<string, Bucket>, key: string, row: AssetPortfolioData) => {
    const b = map[key] ?? { invested: 0, currentValue: 0, profitLoss: 0 };
    b.invested += row.totalInvested;
    b.currentValue += row.currentValue;
    b.profitLoss += row.profitLoss;
    map[key] = b;
  };

  for (const row of rows) {
    add(byCategory, row.asset.category, row);
    if (
      (row.asset.category === "stocks" || row.asset.category === "money_market") &&
      row.asset.country
    ) {
      add(byCountry, row.asset.country, row);
    }
  }

  const totalInvested = rows.reduce((s, r) => s + r.totalInvested, 0);
  const totalCurrentValue = rows.reduce((s, r) => s + r.currentValue, 0);
  const totalProfitLoss = totalCurrentValue - totalInvested;

  return {
    summary: {
      totalInvested,
      totalCurrentValue,
      totalProfitLoss,
      totalProfitLossPercent: totalInvested > 0 ? (totalProfitLoss / totalInvested) * 100 : 0,
    },
    assets: rows.sort((a, b) => b.currentValue - a.currentValue),
    byCategory,
    byCountry,
  };
}

const PERIOD_CONFIG: Record<Period, { days: number; bucket: "day" | "week" | "month" | "year" }> = {
  daily: { days: 30, bucket: "day" },
  weekly: { days: 90, bucket: "week" },
  monthly: { days: 365, bucket: "month" },
  yearly: { days: 365 * 5, bucket: "year" },
};

function bucketKey(d: Date, bucket: "day" | "week" | "month" | "year"): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  if (bucket === "year") return `${y}`;
  if (bucket === "month") return `${y}-${m}`;
  if (bucket === "week") {
    const start = new Date(d);
    start.setUTCDate(d.getUTCDate() - d.getUTCDay());
    return start.toISOString().slice(0, 10);
  }
  return d.toISOString().slice(0, 10);
}

/**
 * Cumulative invested capital over time, with the final point carrying the
 * current market value so the chart shows where the portfolio stands today.
 */
export function buildHistory(
  transactions: Transaction[],
  period: Period,
  currentValue: number,
): HistoryPoint[] {
  const { days, bucket } = PERIOD_CONFIG[period];
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;

  const sorted = [...transactions].sort(
    (a, b) => new Date(a.transaction_date).getTime() - new Date(b.transaction_date).getTime(),
  );
  if (sorted.length === 0) return [];

  const buckets = new Map<string, number>();
  let cumulative = 0;

  for (const t of sorted) {
    const when = new Date(t.transaction_date);
    const amount = t.type === "buy" ? num(t.total_amount) : -num(t.total_amount);
    cumulative = Math.max(0, cumulative + amount);
    if (when.getTime() < cutoff) continue;
    buckets.set(bucketKey(when, bucket), cumulative);
  }

  if (buckets.size === 0) return [];

  const points = [...buckets.entries()]
    .sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .map(([date, invested]) => ({ date, invested, value: invested }));

  points[points.length - 1] = { ...points[points.length - 1], value: currentValue };
  return points;
}
