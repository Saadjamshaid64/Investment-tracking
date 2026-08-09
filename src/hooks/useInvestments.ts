/**
 * React Query hooks for the signed-in user's profile, assets,
 * transactions, prices and derived portfolio analytics.
 */
import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { db } from "@/lib/db";
import type { Asset, PriceSnapshot, Transaction } from "@/lib/portfolio";
import { buildHistory, buildPortfolio } from "@/lib/portfolio";
import type { Category, Period } from "@/lib/calculations";

export interface Profile {
  id: string;
  name: string;
  currency: string;
  created_at: string;
}

export function useSessionUser() {
  return useQuery({
    queryKey: ["session-user"],
    queryFn: async () => {
      const { data } = await supabase.auth.getUser();
      return data.user ? { id: data.user.id, email: data.user.email ?? "" } : null;
    },
  });
}

export function useProfile() {
  return useQuery({
    queryKey: ["profile"],
    queryFn: async (): Promise<Profile | null> => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return null;
      const { data, error } = await db
        .from("profiles")
        .select("id, name, currency, created_at")
        .eq("id", auth.user.id)
        .maybeSingle();
      if (error) throw error;
      return data as Profile | null;
    },
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (updates: { name?: string; currency?: string }) => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Not signed in");
      const { error } = await db.from("profiles").update(updates).eq("id", auth.user.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["profile"] }),
  });
}

export function useAssets() {
  return useQuery({
    queryKey: ["assets"],
    queryFn: async (): Promise<Asset[]> => {
      const { data, error } = await db
        .from("investment_assets")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Asset[];
    },
  });
}

export function useTransactions(assetId?: string) {
  return useQuery({
    queryKey: ["transactions", assetId ?? "all"],
    queryFn: async (): Promise<Transaction[]> => {
      let q = db.from("transactions").select("*").order("transaction_date", { ascending: false });
      if (assetId) q = q.eq("asset_id", assetId);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as Transaction[];
    },
  });
}

export function usePrices() {
  return useQuery({
    queryKey: ["prices"],
    queryFn: async (): Promise<PriceSnapshot[]> => {
      const { data, error } = await db
        .from("price_snapshots")
        .select("asset_id, current_price, recorded_at")
        .order("recorded_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as PriceSnapshot[];
    },
  });
}

/** Everything the dashboard and portfolio screens need, computed client-side. */
export function usePortfolio(period: Period = "monthly") {
  const assets = useAssets();
  const transactions = useTransactions();
  const prices = usePrices();

  const portfolio = useMemo(
    () => buildPortfolio(assets.data ?? [], transactions.data ?? [], prices.data ?? []),
    [assets.data, transactions.data, prices.data],
  );

  const history = useMemo(
    () => buildHistory(transactions.data ?? [], period, portfolio.summary.totalCurrentValue),
    [transactions.data, period, portfolio.summary.totalCurrentValue],
  );

  const refetch = () => {
    void assets.refetch();
    void transactions.refetch();
    void prices.refetch();
  };

  return {
    portfolio,
    history,
    isLoading: assets.isLoading || transactions.isLoading || prices.isLoading,
    isFetching: assets.isFetching || transactions.isFetching || prices.isFetching,
    error: (assets.error ?? transactions.error ?? prices.error) as Error | null,
    refetch,
  };
}

export interface NewAssetInput {
  category: Category;
  name: string;
  symbol?: string | null;
  country?: string | null;
  custom_category?: string | null;
  notes?: string | null;
}

export function useInvestmentMutations() {
  const qc = useQueryClient();
  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ["assets"] });
    void qc.invalidateQueries({ queryKey: ["transactions"] });
    void qc.invalidateQueries({ queryKey: ["prices"] });
  };

  const currentUserId = async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw new Error("Not signed in");
    return data.user.id;
  };

  const createAsset = useMutation({
    mutationFn: async (input: NewAssetInput) => {
      const user_id = await currentUserId();
      const { error } = await db.from("investment_assets").insert({ ...input, user_id });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const deleteAsset = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await db
        .from("investment_assets")
        .update({ is_active: false })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const createTransaction = useMutation({
    mutationFn: async (input: {
      asset_id: string;
      type: "buy" | "sell";
      quantity: number;
      price_per_unit: number;
      transaction_date?: string;
      notes?: string | null;
    }) => {
      const user_id = await currentUserId();
      const total_amount = input.quantity * input.price_per_unit;
      const { error } = await db.from("transactions").insert({
        user_id,
        asset_id: input.asset_id,
        type: input.type,
        quantity: input.quantity,
        price_per_unit: input.price_per_unit,
        total_amount,
        transaction_date: input.transaction_date ?? new Date().toISOString(),
        notes: input.notes ?? null,
      });
      if (error) throw error;

      const { error: priceError } = await db.from("price_snapshots").insert({
        user_id,
        asset_id: input.asset_id,
        current_price: input.price_per_unit,
      });
      if (priceError) throw priceError;
    },
    onSuccess: invalidate,
  });

  const updatePrice = useMutation({
    mutationFn: async (input: { asset_id: string; current_price: number }) => {
      const user_id = await currentUserId();
      const { error } = await db.from("price_snapshots").insert({ ...input, user_id });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  return { createAsset, deleteAsset, createTransaction, updatePrice };
}
