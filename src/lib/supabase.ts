import { createClient } from "@supabase/supabase-js";

/**
 * Both values are public by design (they ship to every browser). Security comes from
 * the RLS rules in supabase/schema.sql, never from hiding these.
 */
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const isConfigured = Boolean(url && key);

export const supabase = createClient(url || "https://ayarlanmadi.supabase.co", key || "ayarlanmadi", {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});

export const MEDIA_BUCKET = "media";
