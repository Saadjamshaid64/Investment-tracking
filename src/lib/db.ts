/**
 * Loosely typed Cloud database handle.
 * Generated table types are not required for these queries; the domain
 * shapes live in src/lib/portfolio.ts instead.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export const db = supabase as unknown as SupabaseClient;
