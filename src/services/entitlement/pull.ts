/**
 * Rights follow the account (spec §17.2, §20): a code redeemed on one device is
 * stored in `public.ent`; every login reads it back so the card / web access
 * also works on the learner's other devices. The server only ever adds rights
 * here — local rights are never removed by this read.
 */
import { getSupabase } from "../supabase";
import { getEnt, saveEnt } from "./store";

export async function pullEnt(uid: string): Promise<void> {
  const db = getSupabase();
  if (!db) return;
  const { data, error } = await db.from("ent").select("campus, web_until").eq("uid", uid).maybeSingle();
  if (error || !data) return;
  const cur = getEnt();
  const until = data.web_until ? Date.parse(data.web_until as string) : 0;
  const next = { ...cur, campus: cur.campus || data.campus === true, webUntil: Math.max(cur.webUntil || 0, until || 0) || undefined };
  if (next.campus !== cur.campus || next.webUntil !== cur.webUntil) saveEnt(next);
}
