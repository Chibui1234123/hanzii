/** Admin statistics and learner calls (008_admin.sql). The server checks is_admin() on every call. */
import { getSupabase } from "@/services/supabase";
import { ADMIN_MSG } from "./api";

export interface Overview {
  accounts: number;
  new_7d: number;
  new_prev_7d: number;
  new_today: number;
  active_today: number;
  active_yesterday: number;
  active_7d: number;
  card_holders: number;
  revenue_7d: number;
  revenue_prev_7d: number;
  revenue_total: number;
  payments_waiting: number;
}
export interface DayValue {
  day: string;
  value: number;
}
export interface AdminUserRow {
  uid: string;
  username: string | null;
  email: string | null;
  created_at: string;
  last_sign_in_at: string | null;
  total_points: number;
  week_points: number;
  week: string | null;
  card: boolean;
  web_until: string | null;
  is_admin: boolean;
  pay_ref: string;
  total_count: number;
}
export interface PrizeRow {
  uid: string;
  username: string | null;
  wp: number;
  awards: number;
  best_day: string | null;
  best_day_points: number;
  max_per_minute: number;
  flag_day: boolean;
  flag_burst: boolean;
}
export interface LedgerRow {
  key: string;
  amount: number;
  mul: number;
  at: string;
  void: boolean;
}
export interface LogRow {
  id: number;
  admin: string | null;
  action: string;
  target: string | null;
  detail: Record<string, unknown>;
  at: string;
}

function db() {
  const c = getSupabase();
  if (!c) throw new Error(ADMIN_MSG.offline);
  return c;
}
const fail = (e: { message: string }) => new Error(/not admin/.test(e.message) ? ADMIN_MSG["not admin"] : ADMIN_MSG.offline);

async function rpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await db().rpc(fn, args);
  if (error) throw fail(error);
  return data as T;
}

export const statsOverview = () => rpc<Overview>("admin_stats_overview");
export const statsSeries = async (metric: "signups" | "active" | "revenue", days: number) =>
  ((await rpc<DayValue[]>("admin_stats_series", { p_metric: metric, p_days: days })) || []).map((r) => ({ day: r.day, value: Number(r.value) }));
export const adminUsers = (q: string, limit: number, offset: number) => rpc<AdminUserRow[]>("admin_users", { p_q: q, p_limit: limit, p_offset: offset });
export const adminUser = (uid: string) => rpc<Record<string, unknown>>("admin_user", { p_uid: uid });
export const prizeReview = (wk: string) => rpc<PrizeRow[]>("admin_prize_review", { p_wk: wk, p_limit: 10 });

/** A learner's point history (admins can read points_ledger). */
export async function userLedger(uid: string, limit = 200): Promise<LedgerRow[]> {
  const { data, error } = await db().from("points_ledger").select("key, amount, mul, at, void").eq("uid", uid).order("at", { ascending: false }).limit(limit);
  if (error) throw fail(error);
  return (data || []) as LedgerRow[];
}

/** A learner's payments (admins can read payments). */
export async function userPayments(uid: string): Promise<{ id: number; amount: number; status: string; created_at: string; note: string | null }[]> {
  const { data, error } = await db().from("payments").select("id, amount, status, created_at, note").eq("uid", uid).order("id", { ascending: false });
  if (error) throw fail(error);
  return data || [];
}

/** Admin log, newest first (admins can read admin_log). */
export async function adminLog(limit = 200): Promise<LogRow[]> {
  const { data, error } = await db().from("admin_log").select("id, admin, action, target, detail, at").order("id", { ascending: false }).limit(limit);
  if (error) throw fail(error);
  return (data || []) as LogRow[];
}
