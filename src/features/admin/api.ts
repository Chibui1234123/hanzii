/** Admin server calls (007_payments.sql). The server checks is_admin() on every call. */
import { getSupabase } from "@/services/supabase";

export interface AdminPayment {
  id: number;
  uid: string;
  username: string | null;
  email: string | null;
  amount: number;
  ref: string;
  status: "pending" | "confirmed" | "rejected";
  note: string | null;
  created_at: string;
  decided_at: string | null;
  has_card: boolean;
}

type Res = { ok: boolean; err?: string };

export const ADMIN_MSG: Record<string, string> = {
  missing: "Không tìm thấy (mã hoặc yêu cầu không tồn tại).",
  ambiguous: "Mã này trùng nhiều tài khoản – xác nhận từ danh sách bên dưới.",
  "not admin": "Tài khoản này không phải quản trị viên.",
  offline: "Chưa kết nối được máy chủ.",
};

async function call(fn: string, args: Record<string, unknown>): Promise<Res> {
  const db = getSupabase();
  if (!db) throw new Error(ADMIN_MSG.offline);
  const { data, error } = await db.rpc(fn, args);
  if (error) throw new Error(/not admin/.test(error.message) ? ADMIN_MSG["not admin"] : ADMIN_MSG.offline);
  const r = data as Res;
  if (!r.ok) throw new Error(ADMIN_MSG[r.err || "offline"] || ADMIN_MSG.offline);
  return r;
}

export async function adminPayments(status: string | null): Promise<AdminPayment[]> {
  const db = getSupabase();
  if (!db) throw new Error(ADMIN_MSG.offline);
  const { data, error } = await db.rpc("admin_payments", { p_status: status });
  if (error) throw new Error(/not admin/.test(error.message) ? ADMIN_MSG["not admin"] : ADMIN_MSG.offline);
  return (data || []) as AdminPayment[];
}

export const adminConfirm = (id: number) => call("admin_confirm", { p_id: id });
export const adminReject = (id: number, note: string) => call("admin_reject", { p_id: id, p_note: note });
export const adminConfirmRef = (ref: string, amount: number) =>
  call("admin_confirm_ref", { p_ref: ref.trim().toUpperCase(), p_amount: amount });
