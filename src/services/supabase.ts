import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { ls } from "@/lib/storage";

/**
 * Shared Supabase client — one connection for Realtime presence, the `hv`
 * score table, accounts and RPCs. Null when env vars are missing (solo mode).
 *
 * Identity: the signed-in account id is stored in `nh:uid` at login
 * (services/auth), so presence, the `hv` row and community code all use it.
 */
let client: SupabaseClient | null = null;

export function supaUid(): string {
  let uid = ls.get("nh:uid") || "";
  if (!uid) {
    uid = crypto.randomUUID();
    ls.set("nh:uid", uid);
  }
  return uid;
}

export function getSupabase(): SupabaseClient | null {
  if (client) return client;
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  if (!url || !key) return null;
  client = createClient(url, key, {
    // heartbeats in a Web Worker so a background tab does not time out
    realtime: { params: { eventsPerSecond: 16 }, worker: true },
  });
  return client;
}
