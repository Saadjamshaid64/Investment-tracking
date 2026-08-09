import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  DollarSign,
  RefreshCw,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { Layout } from "@/components/Layout";
import { useProfile, usePortfolio } from "@/hooks/useInvestments";
import {
  CATEGORY_CONFIG,
  formatCurrency,
  formatPercent,
  getPLColor,
  type Category,
  type Period,
} from "@/lib/calculations";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — PortfolioPro" },
      {
        name: "description",
        content: "Portfolio value, profit and loss, allocation and asset performance at a glance.",
      },
      { property: "og:title", content: "Dashboard — PortfolioPro" },
      { property: "og:description", content: "Your live investment performance overview." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DashboardPage,
});

const PERIODS: Period[] = ["daily", "weekly", "monthly", "yearly"];

function DashboardPage() {
  const [period, setPeriod] = useState<Period>("monthly");
  const { portfolio, history, isFetching, refetch } = usePortfolio(period);
  const { data: profile } = useProfile();
  const currency = profile?.currency ?? "USD";
  const firstName = (profile?.name ?? "Investor").split(" ")[0];

  const { summary, assets, byCategory } = portfolio;
  const pieData = Object.entries(byCategory)
    .filter(([, b]) => b.currentValue > 0)
    .map(([key, b]) => ({
      name: CATEGORY_CONFIG[key as Category]?.label ?? key,
      value: b.currentValue,
      color: CATEGORY_CONFIG[key as Category]?.color ?? "#6B7280",
    }));

  return (
    <Layout>
      <div className="mx-auto max-w-7xl">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold md:text-3xl">
              Good day, {firstName} 👋
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Here is how your portfolio is doing today.
            </p>
          </div>
          <button onClick={refetch} className="btn-ghost flex items-center gap-2 text-sm">
            <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </header>

        <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total Value"
            value={formatCurrency(summary.totalCurrentValue, currency)}
            icon={<DollarSign className="h-4 w-4 text-primary" />}
            tint="bg-primary/10"
          />
          <StatCard
            label="Invested"
            value={formatCurrency(summary.totalInvested, currency)}
            icon={<BarChart3 className="h-4 w-4 text-info" />}
            tint="bg-info/10"
          />
          <StatCard
            label="Profit & Loss"
            value={formatCurrency(summary.totalProfitLoss, currency)}
            sub={formatPercent(summary.totalProfitLossPercent)}
            valueClass={summary.totalProfitLoss >= 0 ? "text-gain" : "text-loss"}
            icon={
              summary.totalProfitLoss >= 0 ? (
                <TrendingUp className="h-4 w-4 text-gain" />
              ) : (
                <TrendingDown className="h-4 w-4 text-loss" />
              )
            }
            tint={summary.totalProfitLoss >= 0 ? "bg-gain/10" : "bg-loss/10"}
          />
          <StatCard
            label="Assets"
            value={String(assets.length)}
            icon={<span className="text-sm">💼</span>}
            tint="bg-surface-3"
          />
        </section>

        <section className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="glass-card p-5 lg:col-span-2">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-lg font-semibold">Investment Timeline</h2>
              <div className="flex gap-1 rounded-xl bg-surface-2 p-1">
                {PERIODS.map((p) => (
                  <button
                    key={p}
                    onClick={() => setPeriod(p)}
                    className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                      period === p
                        ? "bg-primary/15 text-primary"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {history.length === 0 ? (
              <EmptyChart message="No transaction data yet" />
            ) : (
              <div className="h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={history} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                    <defs>
                      <linearGradient id="investGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#00E5A0" stopOpacity={0.45} />
                        <stop offset="100%" stopColor="#00E5A0" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis
                      dataKey="date"
                      tick={{ fill: "#8b93a7", fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      tick={{ fill: "#8b93a7", fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v: number) => `$${Math.round(v / 1000)}k`}
                    />
                    <Tooltip
                      contentStyle={{
                        background: "#1A1E28",
                        border: "1px solid rgba(255,255,255,0.1)",
                        borderRadius: 12,
                        color: "#fff",
                        fontSize: 12,
                      }}
                      formatter={(value: number | string) => [
                        formatCurrency(Number(value), currency),
                        "Invested",
                      ]}
                    />
                    <Area
                      type="monotone"
                      dataKey="invested"
                      stroke="#00E5A0"
                      strokeWidth={2}
                      fill="url(#investGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="glass-card p-5">
            <h2 className="mb-4 font-display text-lg font-semibold">Allocation</h2>
            {pieData.length === 0 ? (
              <EmptyChart message="Add investments to see allocation" />
            ) : (
              <>
                <div className="h-[220px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={55}
                        outerRadius={85}
                        paddingAngle={3}
                        stroke="none"
                      >
                        {pieData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          background: "#1A1E28",
                          border: "1px solid rgba(255,255,255,0.1)",
                          borderRadius: 12,
                          color: "#fff",
                          fontSize: 12,
                        }}
                        formatter={(value: number | string) => formatCurrency(Number(value), currency)}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <ul className="mt-3 flex flex-col gap-2">
                  {pieData.map((entry) => (
                    <li key={entry.name} className="flex items-center gap-2 text-xs">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: entry.color }}
                      />
                      <span className="text-muted-foreground">{entry.name}</span>
                      <span className="num ml-auto">
                        {formatCurrency(entry.value, currency, true)}
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </section>

        <section className="glass-card overflow-hidden">
          <h2 className="border-b border-border px-5 py-4 font-display text-lg font-semibold">
            Asset Performance
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="text-left text-xs text-muted-foreground">
                  <th className="px-5 py-3 font-medium">Asset</th>
                  <th className="px-5 py-3 font-medium">Category</th>
                  <th className="px-5 py-3 text-right font-medium">Invested</th>
                  <th className="px-5 py-3 text-right font-medium">Value</th>
                  <th className="px-5 py-3 text-right font-medium">P&L</th>
                </tr>
              </thead>
              <tbody>
                {assets.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-muted-foreground">
                      No assets yet — add your first investment from the Portfolio page.
                    </td>
                  </tr>
                )}
                {assets.map((row) => {
                  const cfg = CATEGORY_CONFIG[row.asset.category];
                  const up = row.profitLoss >= 0;
                  return (
                    <tr key={row.asset.id} className="border-t border-border">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <span
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-sm"
                            style={{ backgroundColor: `${cfg.color}1A` }}
                          >
                            {cfg.icon}
                          </span>
                          <span>
                            <span className="block font-medium">{row.asset.name}</span>
                            {row.asset.symbol && (
                              <span className="num block text-xs text-muted-foreground">
                                {row.asset.symbol}
                              </span>
                            )}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className="badge"
                          style={{ backgroundColor: `${cfg.color}1A`, color: cfg.color }}
                        >
                          {cfg.label}
                        </span>
                      </td>
                      <td className="num px-5 py-4 text-right">
                        {formatCurrency(row.totalInvested, currency)}
                      </td>
                      <td className="num px-5 py-4 text-right">
                        {formatCurrency(row.currentValue, currency)}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <span
                          className="num inline-flex items-center justify-end gap-1"
                          style={{ color: getPLColor(row.profitLoss) }}
                        >
                          {up ? (
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          ) : (
                            <ArrowDownRight className="h-3.5 w-3.5" />
                          )}
                          {formatCurrency(row.profitLoss, currency)}
                        </span>
                        <span
                          className="num block text-xs"
                          style={{ color: getPLColor(row.profitLoss) }}
                        >
                          {formatPercent(row.profitLossPercent)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </Layout>
  );
}

function StatCard({
  label,
  value,
  sub,
  icon,
  tint,
  valueClass,
}: {
  label: string;
  value: string;
  sub?: string;
  icon: React.ReactNode;
  tint: string;
  valueClass?: string;
}) {
  return (
    <div className="stat-card">
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">{label}</span>
        <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${tint}`}>
          {icon}
        </span>
      </div>
      <span className={`num text-2xl font-semibold ${valueClass ?? ""}`}>{value}</span>
      {sub && <span className={`num text-xs ${valueClass ?? "text-muted-foreground"}`}>{sub}</span>}
    </div>
  );
}

function EmptyChart({ message }: { message: string }) {
  return (
    <div className="flex h-[220px] items-center justify-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">
      {message}
    </div>
  );
}
