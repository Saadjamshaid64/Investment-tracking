import { createFileRoute, Link } from "@tanstack/react-router";
import { BarChart3, Globe2, PieChart, TrendingUp } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";


export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "PortfolioPro — Investment Portfolio Tracker" },
      {
        name: "description",
        content:
          "Track stocks, crypto, money market funds and property in one place. Real-time profit and loss, allocation charts and country exposure.",
      },
      { property: "og:title", content: "PortfolioPro — Investment Portfolio Tracker" },
      {
        property: "og:description",
        content:
          "Track stocks, crypto, money market funds and property in one place. Real-time profit and loss, allocation charts and country exposure.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const FEATURES = [
  {
    icon: BarChart3,
    title: "Multi-category tracking",
    body: "Stocks, crypto, money market funds, property and anything else — one unified portfolio.",
  },
  {
    icon: TrendingUp,
    title: "Real profit & loss",
    body: "Average-cost basis across every buy and sell, compared against your latest recorded prices.",
  },
  {
    icon: PieChart,
    title: "Allocation charts",
    body: "Donut allocation by category and a cumulative timeline across daily to yearly periods.",
  },
  {
    icon: Globe2,
    title: "Country exposure",
    body: "See where your stocks and money market holdings sit geographically.",
  },
];

function Landing() {
  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="pointer-events-none absolute top-[-25%] left-1/2 h-[620px] w-[620px] -translate-x-1/2 rounded-full bg-primary/10 blur-[140px]" />

      <header className="relative mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <span className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-primary" />
          <span className="font-display text-lg font-bold">PortfolioPro</span>
        </span>
        <span className="flex items-center gap-2">
          <ThemeToggle />
          <Link to="/auth" search={{ mode: "login" as const }} className="btn-ghost text-sm">
            Sign in
          </Link>
        </span>

      </header>

      <main className="relative mx-auto max-w-6xl px-6 pb-24">
        <section className="animate-fade-up py-16 text-center md:py-24">
          <span className="badge border border-primary/25 bg-primary/10 text-primary">
            Investment Portfolio Tracker
          </span>
          <h1 className="mx-auto mt-6 max-w-3xl font-display text-4xl leading-tight font-bold md:text-6xl">
            Every investment you hold, in one honest dashboard.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base text-muted-foreground md:text-lg">
            PortfolioPro tracks stocks, crypto, money market funds and property with true
            average-cost profit and loss, allocation charts and full transaction history.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/auth" search={{ mode: "register" as const }} className="btn-primary">
              Create free account
            </Link>
            <Link to="/auth" search={{ mode: "login" as const }} className="btn-ghost py-3">
              I already have one
            </Link>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            New accounts start with a demo portfolio so the charts make sense immediately.
          </p>
        </section>

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <article key={title} className="glass-card p-6">
              <span className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Icon className="h-5 w-5" />
              </span>
              <h2 className="font-display text-lg font-semibold">{title}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{body}</p>
            </article>
          ))}
        </section>
      </main>
    </div>
  );
}
