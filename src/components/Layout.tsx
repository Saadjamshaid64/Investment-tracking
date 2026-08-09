/**
 * App shell: fixed sidebar navigation + scrollable content area.
 */
import type { ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { LayoutDashboard, LogOut, PieChart, TrendingUp, User } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useProfile, useSessionUser } from "@/hooks/useInvestments";
import { useQueryClient } from "@tanstack/react-query";
import { ThemeToggle } from "@/components/ThemeToggle";


const NAV = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/portfolio", label: "Portfolio", icon: PieChart },
  { to: "/profile", label: "Profile", icon: User },
] as const;

export function Layout({ children }: { children: ReactNode }) {
  const { data: profile } = useProfile();
  const { data: sessionUser } = useSessionUser();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const name = profile?.name ?? "Investor";

  const signOut = async () => {
    await supabase.auth.signOut();
    qc.clear();
    void navigate({ to: "/auth" });
  };

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col justify-between border-r border-border bg-surface-1 p-5 md:flex">
        <div>
          <div className="mb-8 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <TrendingUp className="h-5 w-5" />
            </span>
            <span>
              <span className="block font-display text-lg font-bold">PortfolioPro</span>
              <span className="block text-xs text-muted-foreground">Investment Tracker</span>
            </span>
          </div>

          <nav className="flex flex-col gap-1">
            {NAV.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                className="flex items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground"
                activeProps={{
                  className:
                    "flex items-center gap-3 rounded-xl border border-primary/30 bg-primary/10 px-3 py-2.5 text-sm font-medium text-primary",
                }}
              >
                <Icon className="h-4 w-4" />
                {label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="rounded-xl border border-border bg-surface-2 p-3">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/15 font-semibold text-primary">
              {name.charAt(0).toUpperCase()}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium">{name}</span>
              <span className="block truncate text-xs text-muted-foreground">
                {sessionUser?.email}
              </span>
            </span>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <ThemeToggle />
            <button
              onClick={signOut}
              className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign out
            </button>
          </div>
        </div>
      </aside>


      {/* Mobile top bar */}
      <div className="fixed inset-x-0 top-0 z-20 flex items-center gap-2 border-b border-border bg-surface-1 px-4 py-3 md:hidden">
        <TrendingUp className="h-5 w-5 text-primary" />
        <span className="font-display font-bold">PortfolioPro</span>
        <nav className="ml-auto flex gap-1">
          {NAV.map(({ to, icon: Icon, label }) => (
            <Link
              key={to}
              to={to}
              aria-label={label}
              className="rounded-lg p-2 text-muted-foreground"
              activeProps={{ className: "rounded-lg p-2 bg-primary/10 text-primary" }}
            >
              <Icon className="h-4 w-4" />
            </Link>
          ))}
          <ThemeToggle className="border-transparent bg-transparent p-2" />
          <button
            onClick={signOut}
            aria-label="Sign out"
            className="cursor-pointer rounded-lg p-2 text-muted-foreground"
          >
            <LogOut className="h-4 w-4" />
          </button>

        </nav>
      </div>

      <main className="flex-1 overflow-auto px-4 pt-20 pb-10 md:ml-64 md:px-8 md:pt-8">
        {children}
      </main>
    </div>
  );
}
