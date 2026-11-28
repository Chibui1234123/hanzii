/**
 * Activation codes (spec §17.2). Formats are unchanged:
 *   NHK-XXXXXX-CCCC (card) · NHW-YYMMDDXX-CCCC (website pass, YYMMDD = expiry)
 * The check digits are verified on the server (`redeem_code` RPC) because a
 * salt shipped in the browser lets anyone forge codes (spec §23). In dev with
 * no server, a dev-only salt is used so the flow can still be tested locally.
 */
import { getSupabase } from "../supabase";
import { saveEnt, getEnt } from "./store";
import { devCheck, devMake } from "./dev-codes";
import { dmy } from "@/lib/helpers";

export interface ParsedCode {
  kind: "campus" | "web";
  until?: number;
}

export const MSG = {
  empty: "Nhập mã kích hoạt trước đã.",
  bad: "Mã chưa đúng. Kiểm tra lại từng ký tự hoặc nhắn Fanpage NowHanzi.",
  expired: (t: number) => `Mã này đã hết hạn ngày ${dmy(t)}. Nhắn NowHanzi để gia hạn.`,
  offline: "Chưa kết nối được máy chủ kích hoạt. Kiểm tra mạng rồi thử lại.",
  used: "Mã này đã được dùng cho tài khoản khác. Nhắn Fanpage NowHanzi nếu bạn là người mua mã.",
  login: "Đăng nhập trước rồi nhập mã nhé.",
};

const RE_K = /^NHK-[A-Z2-9]{6}-[A-Z2-9]{4}$/;
const RE_W = /^NHW-\d{6}[A-Z2-9]{2}-[A-Z2-9]{4}$/;

/** Upper-case and strip spaces (codes are case/space-insensitive). */
export const normCode = (raw: string) => String(raw || "").toUpperCase().replace(/\s+/g, "");

/** Local shape check before calling the server. */
export function shapeOk(c: string): boolean {
  return RE_K.test(c) || RE_W.test(c);
}

interface RedeemRow {
  ok: boolean;
  kind?: "campus" | "web";
  until?: string | null;
  err?: "bad" | "expired" | "used" | "login";
  exp?: string;
}

async function serverRedeem(c: string): Promise<ParsedCode> {
  const db = getSupabase();
  if (!db) {
    if (import.meta.env.DEV) return devCheck(c);
    throw new Error(MSG.offline);
  }
  const { data, error } = await db.rpc("redeem_code", { p_code: c });
  // Dev only: RPC not migrated yet (PGRST202 = function not found).
  if (error && import.meta.env.DEV && error.code === "PGRST202") return devCheck(c);
  if (error) throw new Error(MSG.offline);
  const r = data as RedeemRow;
  if (r.ok && r.kind) return { kind: r.kind, until: r.until ? Date.parse(r.until) : undefined };
  if (r.err === "expired" && r.exp) throw new Error(MSG.expired(Date.parse(r.exp)));
  if (r.err === "used") throw new Error(MSG.used);
  if (r.err === "login") throw new Error(MSG.login);
  throw new Error(MSG.bad);
}

/** Redeem a code and unlock on this device. Throws with a spec message. */
export async function activate(raw: string): Promise<ParsedCode> {
  const c = normCode(raw);
  if (!c) throw new Error(MSG.empty);
  if (!shapeOk(c)) throw new Error(MSG.bad);
  const r = await serverRedeem(c);
  const e = { ...getEnt() };
  if (r.kind === "campus") e.campus = true;
  else e.webUntil = Math.max(e.webUntil || 0, r.until || 0);
  saveEnt(e);
  return r;
}

/** Owner: create a code (server `make_code`; dev fallback). Web pass = 30 days. */
export async function makeCode(kind: "campus" | "web"): Promise<string> {
  const db = getSupabase();
  if (db) {
    const { data, error } = await db.rpc("make_code", { p_kind: kind });
    if (!error && typeof data === "string") return data;
  }
  if (import.meta.env.DEV) return devMake(kind);
  throw new Error("Chỉ quản trị viên mới tạo được mã.");
}
