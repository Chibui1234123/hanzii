/**
 * Bank-transfer confirmation (007_payments.sql, plan 22.5):
 * - payRef(): the account's fixed 6-character payment code (in the transfer note);
 * - requestPayment(): "Tôi đã chuyển khoản" → pending request for an admin;
 * - lastPayment(): newest request of this account (status, admin note);
 * - checkPaid(): when confirmed, load the card from the server (pullEnt).
 */
import { getSupabase } from "../supabase";
import { currentUser } from "../auth/store";
import { pullEnt } from "./pull";
import { getEnt } from "./store";

export type PayStatus = "pending" | "confirmed" | "rejected";
export interface Payment {
  id: number;
  status: PayStatus;
  note?: string | null;
  ref: string;
}

export const PAY_MSG = {
  login: "Đăng nhập trước rồi bấm lại nhé.",
  owned: "Tài khoản này đã có Thẻ học viên.",
  many: "Bạn đã gửi nhiều yêu cầu hôm nay. Nhắn Fanpage NowHanzi để được hỗ trợ.",
  offline: "Chưa kết nối được máy chủ. Kiểm tra mạng rồi thử lại.",
};

let refCache: { uid: string; ref: string } | null = null;

export async function payRef(): Promise<string> {
  const db = getSupabase();
  const user = currentUser();
  if (!db || !user) return "";
  if (refCache?.uid === user.id) return refCache.ref;
  const { data, error } = await db.rpc("pay_ref");
  if (error || typeof data !== "string") return "";
  refCache = { uid: user.id, ref: data };
  return data;
}

export async function requestPayment(amount: number): Promise<Payment> {
  const db = getSupabase();
  if (!db) throw new Error(PAY_MSG.offline);
  const { data, error } = await db.rpc("request_payment", { p_amount: amount });
  if (error) throw new Error(PAY_MSG.offline);
  const r = data as { ok: boolean; err?: keyof typeof PAY_MSG; id?: number; ref?: string; status?: PayStatus };
  if (!r.ok) throw new Error(PAY_MSG[r.err || "offline"] || PAY_MSG.offline);
  return { id: r.id!, ref: r.ref!, status: r.status || "pending" };
}

export async function lastPayment(): Promise<Payment | null> {
  const db = getSupabase();
  if (!db || !currentUser()) return null;
  const { data, error } = await db.from("payments").select("id, status, note, ref").order("id", { ascending: false }).limit(1);
  if (error || !data?.length) return null;
  return data[0] as Payment;
}

/** Newest request; if confirmed and the card is not here yet, load it. */
export async function checkPaid(): Promise<Payment | null> {
  const p = await lastPayment();
  const user = currentUser();
  if (p?.status === "confirmed" && user && !getEnt().campus) await pullEnt(user.id);
  return p;
}
