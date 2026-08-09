import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowDownRight, ArrowUpRight, Plus, RefreshCw, Trash2, TrendingUp } from "lucide-react";
import { Layout } from "@/components/Layout";
import {
  useInvestmentMutations,
  usePortfolio,
  useProfile,
  type NewAssetInput,
} from "@/hooks/useInvestments";
import {
  CATEGORIES,
  CATEGORY_CONFIG,
  COUNTRIES,
  formatCurrency,
  formatNumber,
  formatPercent,
  getPLColor,
  type Category,
} from "@/lib/calculations";
import type { AssetPortfolioData } from "@/lib/portfolio";

export const Route = createFileRoute("/_authenticated/portfolio")({
  head: () => ({
    meta: [
      { title: "Portfolio — PortfolioPro" },
      {
        name: "description",
        content:
          "Manage every holding: add investments, record buy and sell transactions and review country exposure.",
      },
      { property: "og:title", content: "Portfolio — PortfolioPro" },
      { property: "og:description", content: "Manage holdings and transactions." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PortfolioPage,
});

function PortfolioPage() {
  const { portfolio, isFetching, refetch } = usePortfolio();
  const { data: profile } = useProfile();
  const currency = profile?.currency ?? "USD";

  const [categoryFilter, setCategoryFilter] = useState<Category | "all">("all");
  const [countryFilter, setCountryFilter] = useState<string>("all");
  const [assetModal, setAssetModal] = useState(false);
  const [txAsset, setTxAsset] = useState<AssetPortfolioData | null>(null);

  const countries = useMemo(
    () =>
      [
        ...new Set(
          portfolio.assets
            .filter(
              (r) => r.asset.category === "stocks" || r.asset.category === "money_market",
            )
            .map((r) => r.asset.country)
            .filter((c): c is string => !!c),
        ),
      ].sort(),
    [portfolio.assets],
  );

  const visible = portfolio.assets.filter((r) => {
    if (categoryFilter !== "all" && r.asset.category !== categoryFilter) return false;
    if (countryFilter !== "all" && r.asset.country !== countryFilter) return false;
    return true;
  });

  const { deleteAsset } = useInvestmentMutations();
  const countryEntries = Object.entries(portfolio.byCountry);

  return (
    <Layout>
      <div className="mx-auto max-w-7xl">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold md:text-3xl">Portfolio</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {portfolio.assets.length} active {portfolio.assets.length === 1 ? "asset" : "assets"} ·{" "}
              {formatCurrency(portfolio.summary.totalCurrentValue, currency)} total value
            </p>
          </div>
          <div className="flex gap-2">
            <button onClick={refetch} className="btn-ghost flex items-center gap-2 text-sm">
              <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
              Refresh
            </button>
            <button
              onClick={() => setAssetModal(true)}
              className="btn-primary flex items-center gap-2 py-2.5 text-sm"
            >
              <Plus className="h-4 w-4" /> Add Investment
            </button>
          </div>
        </header>

        <div className="mb-6 flex flex-wrap items-center gap-2">
          <FilterTab
            active={categoryFilter === "all"}
            onClick={() => setCategoryFilter("all")}
            label="All"
          />
          {CATEGORIES.map((c) => (
            <FilterTab
              key={c}
              active={categoryFilter === c}
              onClick={() => setCategoryFilter(c)}
              label={`${CATEGORY_CONFIG[c].icon} ${CATEGORY_CONFIG[c].label}`}
            />
          ))}
          {countries.length > 0 && (
            <select
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              className="input-base ml-auto w-auto py-2 text-xs"
            >
              <option value="all">All countries</option>
              {countries.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          )}
        </div>

        <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visible.length === 0 && (
            <div className="glass-card col-span-full p-10 text-center text-sm text-muted-foreground">
              No investments match this filter.
            </div>
          )}
          {visible.map((row) => {
            const cfg = CATEGORY_CONFIG[row.asset.category];
            const up = row.profitLoss >= 0;
            return (
              <article key={row.asset.id} className="glass-card animate-fade-up p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span
                      className="flex h-10 w-10 items-center justify-center rounded-xl"
                      style={{ backgroundColor: `${cfg.color}1A` }}
                    >
                      {cfg.icon}
                    </span>
                    <div>
                      <h2 className="font-display text-base font-semibold">{row.asset.name}</h2>
                      <p className="num text-xs text-muted-foreground">
                        {[row.asset.symbol, row.asset.country, row.asset.custom_category]
                          .filter(Boolean)
                          .join(" · ") || "—"}
                      </p>
                    </div>
                  </div>
                  <span
                    className="badge shrink-0"
                    style={{ backgroundColor: `${cfg.color}1A`, color: cfg.color }}
                  >
                    {cfg.label}
                  </span>
                </div>

                <dl className="mt-4 grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <dt className="text-muted-foreground">Invested</dt>
                    <dd className="num mt-0.5 text-sm">
                      {formatCurrency(row.totalInvested, currency, true)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Value</dt>
                    <dd className="num mt-0.5 text-sm">
                      {formatCurrency(row.currentValue, currency, true)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Qty held</dt>
                    <dd className="num mt-0.5 text-sm">{formatNumber(row.quantityHeld)}</dd>
                  </div>
                </dl>

                <div
                  className="mt-4 flex items-center justify-between rounded-xl bg-surface-2 px-3 py-2.5"
                  style={{ color: getPLColor(row.profitLoss) }}
                >
                  <span className="num flex items-center gap-1 text-sm font-medium">
                    {up ? (
                      <ArrowUpRight className="h-4 w-4" />
                    ) : (
                      <ArrowDownRight className="h-4 w-4" />
                    )}
                    {formatCurrency(row.profitLoss, currency)}
                  </span>
                  <span className="num text-sm">{formatPercent(row.profitLossPercent)}</span>
                </div>

                <div className="mt-4 flex gap-2">
                  <button
                    onClick={() => setTxAsset(row)}
                    className="btn-ghost flex flex-1 items-center justify-center gap-2 text-xs"
                  >
                    <TrendingUp className="h-3.5 w-3.5" /> Transaction
                  </button>
                  <button
                    onClick={() => {
                      if (confirm(`Remove ${row.asset.name} from your portfolio?`))
                        deleteAsset.mutate(row.asset.id);
                    }}
                    aria-label={`Delete ${row.asset.name}`}
                    className="cursor-pointer rounded-xl border border-border bg-surface-2 px-3 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </section>

        {countryEntries.length > 0 && (
          <section className="mt-8">
            <h2 className="mb-3 font-display text-lg font-semibold">Country Breakdown</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {countryEntries.map(([country, bucket]) => (
                <div key={country} className="glass-card p-4">
                  <p className="text-xs text-muted-foreground">{country}</p>
                  <p className="num mt-1 text-lg font-semibold">
                    {formatCurrency(bucket.currentValue, currency, true)}
                  </p>
                  <p className="num text-xs" style={{ color: getPLColor(bucket.profitLoss) }}>
                    {formatCurrency(bucket.profitLoss, currency)}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      {assetModal && <AddAssetModal onClose={() => setAssetModal(false)} />}
      {txAsset && <AddTransactionModal row={txAsset} onClose={() => setTxAsset(null)} />}
    </Layout>
  );
}

function FilterTab({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
        active
          ? "border-primary/30 bg-primary/10 text-primary"
          : "border-border bg-surface-1 text-muted-foreground hover:text-foreground"
      }`}
    >
      {label}
    </button>
  );
}

function Modal({
  title,
  subtitle,
  children,
  onClose,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="glass-card animate-fade-up max-h-[90vh] w-full max-w-lg overflow-y-auto p-6">
        <h2 className="font-display text-xl font-bold">{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
        <div className="mt-5">{children}</div>
      </div>
      <button className="sr-only" onClick={onClose}>
        Close
      </button>
    </div>
  );
}

function AddAssetModal({ onClose }: { onClose: () => void }) {
  const { createAsset } = useInvestmentMutations();
  const [form, setForm] = useState<NewAssetInput>({ category: "stocks", name: "" });
  const [error, setError] = useState<string | null>(null);

  const needsCountry = form.category === "stocks" || form.category === "money_market";
  const needsSymbol =
    form.category === "stocks" || form.category === "crypto" || form.category === "money_market";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (form.name.trim().length < 1) {
      setError("Name is required");
      return;
    }
    try {
      await createAsset.mutateAsync({
        category: form.category,
        name: form.name.trim().slice(0, 100),
        symbol: needsSymbol ? (form.symbol?.trim().slice(0, 20) || null) : null,
        country: needsCountry ? (form.country || null) : null,
        custom_category:
          form.category === "other" ? (form.custom_category?.trim().slice(0, 100) || null) : null,
        notes: form.notes?.trim().slice(0, 500) || null,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add investment");
    }
  };

  return (
    <Modal title="Add Investment" onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        {error && <p className="text-sm text-destructive">{error}</p>}

        <Field label="Category">
          <select
            className="input-base"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value as Category })}
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_CONFIG[c].label}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Name">
          <input
            className="input-base"
            value={form.name}
            maxLength={100}
            required
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="e.g. Apple Inc."
          />
        </Field>

        {needsCountry && (
          <Field label="Country">
            <select
              className="input-base"
              value={form.country ?? ""}
              onChange={(e) => setForm({ ...form, country: e.target.value })}
            >
              <option value="">Select a country</option>
              {COUNTRIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Field>
        )}

        {needsSymbol && (
          <Field label="Symbol">
            <input
              className="input-base"
              maxLength={20}
              value={form.symbol ?? ""}
              onChange={(e) => setForm({ ...form, symbol: e.target.value })}
              placeholder="AAPL"
            />
          </Field>
        )}

        {form.category === "other" && (
          <Field label="Custom category">
            <input
              className="input-base"
              maxLength={100}
              value={form.custom_category ?? ""}
              onChange={(e) => setForm({ ...form, custom_category: e.target.value })}
              placeholder="e.g. Collectibles"
            />
          </Field>
        )}

        <Field label="Notes (optional)">
          <textarea
            className="input-base"
            rows={2}
            maxLength={500}
            value={form.notes ?? ""}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
          />
        </Field>

        <div className="flex gap-2">
          <button type="button" onClick={onClose} className="btn-ghost flex-1">
            Cancel
          </button>
          <button type="submit" className="btn-primary flex-1" disabled={createAsset.isPending}>
            {createAsset.isPending ? "Adding..." : "Add Investment"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function AddTransactionModal({
  row,
  onClose,
}: {
  row: AssetPortfolioData;
  onClose: () => void;
}) {
  const { createTransaction } = useInvestmentMutations();
  const { data: profile } = useProfile();
  const currency = profile?.currency ?? "USD";

  const [type, setType] = useState<"buy" | "sell">("buy");
  const [quantity, setQuantity] = useState("");
  const [price, setPrice] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

  const qty = parseFloat(quantity);
  const unit = parseFloat(price);
  const total = Number.isFinite(qty) && Number.isFinite(unit) ? qty * unit : null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!(qty > 0) || !(unit > 0)) {
      setError("Quantity and price must be positive numbers");
      return;
    }
    if (type === "sell" && qty > row.quantityHeld) {
      setError(`You only hold ${formatNumber(row.quantityHeld)} units`);
      return;
    }
    try {
      await createTransaction.mutateAsync({
        asset_id: row.asset.id,
        type,
        quantity: qty,
        price_per_unit: unit,
        transaction_date: new Date(date).toISOString(),
        notes: notes.trim().slice(0, 500) || null,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save transaction");
    }
  };

  return (
    <Modal title="Record Transaction" subtitle={row.asset.name} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        {error && <p className="text-sm text-destructive">{error}</p>}

        <div className="flex gap-2 rounded-xl bg-surface-2 p-1">
          {(["buy", "sell"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setType(t)}
              className={`flex-1 cursor-pointer rounded-lg py-2 text-sm font-medium capitalize transition-colors ${
                type === t
                  ? t === "buy"
                    ? "bg-gain/15 text-gain"
                    : "bg-loss/15 text-loss"
                  : "text-muted-foreground"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Quantity">
            <input
              className="input-base num"
              type="number"
              step="any"
              min="0"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              required
            />
          </Field>
          <Field label="Price per unit">
            <input
              className="input-base num"
              type="number"
              step="any"
              min="0"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              required
            />
          </Field>
        </div>

        {total !== null && total > 0 && (
          <p className="num rounded-xl border border-border bg-surface-2 px-4 py-3 text-sm">
            Total: <span className="text-primary">{formatCurrency(total, currency)}</span>
          </p>
        )}

        <Field label="Date">
          <input
            className="input-base"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </Field>

        <Field label="Notes (optional)">
          <textarea
            className="input-base"
            rows={2}
            maxLength={500}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </Field>

        <div className="flex gap-2">
          <button type="button" onClick={onClose} className="btn-ghost flex-1">
            Cancel
          </button>
          <button
            type="submit"
            className="btn-primary flex-1"
            disabled={createTransaction.isPending}
          >
            {createTransaction.isPending ? "Saving..." : "Save Transaction"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}
