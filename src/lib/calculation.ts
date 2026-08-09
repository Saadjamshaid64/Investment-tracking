/**
 * Formatting helpers, category/country config and P&L color logic
 * shared across every PortfolioPro screen.
 */

export type Category = "stocks" | "crypto" | "money_market" | "property" | "other";

export const CATEGORY_CONFIG: Record<
  Category,
  { label: string; color: string; icon: string }
> = {
  stocks: { label: "Stocks", color: "#4D9FFF", icon: "📈" },
  crypto: { label: "Crypto", color: "#FFB627", icon: "₿" },
  money_market: { label: "Money Market", color: "#00E5A0", icon: "🏦" },
  property: { label: "Property", color: "#A78BFA", icon: "🏠" },
  other: { label: "Other", color: "#FB923C", icon: "💼" },
};

export const CATEGORIES = Object.keys(CATEGORY_CONFIG) as Category[];

export const COUNTRIES = [
  "Pakistan",
  "United States",
  "United Kingdom",
  "Germany",
  "France",
  "China",
  "Japan",
  "India",
  "UAE",
  "Saudi Arabia",
  "Canada",
  "Australia",
  "Singapore",
  "Hong Kong",
  "Switzerland",
  "Netherlands",
  "South Korea",
  "Brazil",
  "Other",
];

export const CURRENCIES = ["USD", "PKR", "EUR", "GBP", "JPY", "CAD", "AUD"];

export type Period = "daily" | "weekly" | "monthly" | "yearly";

export const PERIOD_LABELS: Record<Period, string> = {
  daily: "Daily (Last 30 Days)",
  weekly: "Weekly (Last 90 Days)",
  monthly: "Monthly (Last 12 Months)",
  yearly: "Yearly (Last 5 Years)",
};

export function formatCurrency(amount: number, currency = "USD", compact = false): string {
  const useCompact = compact && Math.abs(amount) >= 1000;
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      notation: useCompact ? "compact" : "standard",
      maximumFractionDigits: useCompact ? 1 : 2,
      minimumFractionDigits: useCompact ? 0 : 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

export function formatPercent(value: number, decimals = 2): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(decimals)}%`;
}

export function formatNumber(value: number): string {
  if (Math.abs(value) >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (Math.abs(value) >= 1_000) return `${(value / 1_000).toFixed(2)}K`;
  return `${Number(value.toFixed(4))}`;
}

/** Chart-facing hex values; Recharts cannot read CSS tokens. */
export const PL_COLORS = { gain: "#00E5A0", loss: "#FF4D6D", flat: "#6B7280" };

export function getPLColor(value: number): string {
  if (value > 0) return PL_COLORS.gain;
  if (value < 0) return PL_COLORS.loss;
  return PL_COLORS.flat;
}
