import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Layout } from "@/components/Layout";
import { useProfile, useSessionUser, useUpdateProfile } from "@/hooks/useInvestments";
import { CURRENCIES } from "@/lib/calculations";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({
    meta: [
      { title: "Profile Settings — PortfolioPro" },
      {
        name: "description",
        content: "Update your display name and reporting currency for PortfolioPro.",
      },
      { property: "og:title", content: "Profile Settings — PortfolioPro" },
      { property: "og:description", content: "Manage your PortfolioPro account preferences." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { data: profile } = useProfile();
  const { data: sessionUser } = useSessionUser();
  const updateProfile = useUpdateProfile();

  const [name, setName] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (profile) {
      setName(profile.name);
      setCurrency(profile.currency);
    }
  }, [profile]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    if (name.trim().length < 2) {
      setMessage({ kind: "error", text: "Name must be at least 2 characters" });
      return;
    }
    try {
      await updateProfile.mutateAsync({ name: name.trim().slice(0, 100), currency });
      setMessage({ kind: "ok", text: "Profile updated" });
    } catch (err) {
      setMessage({
        kind: "error",
        text: err instanceof Error ? err.message : "Could not save changes",
      });
    }
  };

  return (
    <Layout>
      <div className="mx-auto max-w-2xl">
        <h1 className="mb-6 font-display text-2xl font-bold md:text-3xl">Profile Settings</h1>

        <form onSubmit={submit} className="glass-card flex flex-col gap-4 p-6">
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-muted-foreground">
              Display name
            </span>
            <input
              className="input-base"
              value={name}
              maxLength={100}
              onChange={(e) => setName(e.target.value)}
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-muted-foreground">
              Reporting currency
            </span>
            <select
              className="input-base"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          {message && (
            <p
              className={`text-sm ${message.kind === "ok" ? "text-gain" : "text-destructive"}`}
              role="status"
            >
              {message.text}
            </p>
          )}

          <button type="submit" className="btn-primary" disabled={updateProfile.isPending}>
            {updateProfile.isPending ? "Saving..." : "Save Changes"}
          </button>
        </form>

        <section className="glass-card mt-4 p-6">
          <h2 className="font-display text-lg font-semibold">Account Info</h2>
          <dl className="mt-4 flex flex-col gap-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Email address</dt>
              <dd className="truncate">{sessionUser?.email ?? "—"}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Member since</dt>
              <dd>
                {profile
                  ? new Date(profile.created_at).toLocaleDateString(undefined, {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })
                  : "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">User ID</dt>
              <dd className="num truncate text-xs text-muted-foreground">
                {profile ? `${profile.id.slice(0, 8)}…${profile.id.slice(-4)}` : "—"}
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </Layout>
  );
}
