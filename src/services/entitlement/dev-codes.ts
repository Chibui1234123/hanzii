/**
 * Dev-only local code check, used when the `redeem_code` RPC is not available
 * (solo mode on localhost). Calls are guarded by `import.meta.env.DEV`, so this
 * module is dropped from production builds. The salt here is NOT the
 * production salt — real codes are only valid on the server.
 *
 * Algorithm (same as the server SQL `nh_check`): FNV-1a 32-bit over
 * `salt + "|" + body`, then 4 base-32 digits from the alphabet below.
 */
import { now } from "@/lib/clock";
import type { ParsedCode } from "./codes";

export const AL = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const DEV_SALT = "nowhanzi-dev-only";

export function fnv1a(s: string): number {
  let h = 0x811c9dc5;
  for (const ch of s) {
    h ^= ch.codePointAt(0)!;
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export function checkDigits(body: string, salt: string): string {
  let h = fnv1a(salt + "|" + body);
  let o = "";
  for (let i = 0; i < 4; i++) {
    o += AL[h % 32];
    h = Math.floor(h / 32);
  }
  return o;
}

function rnd(n: number): string {
  const a = new Uint32Array(n);
  crypto.getRandomValues(a);
  return Array.from(a, (x) => AL[x % 32]).join("");
}

const yymmdd = (d: Date) =>
  [d.getFullYear() % 100, d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("");

export function devMake(kind: "campus" | "web"): string {
  const body = kind === "campus" ? "NHK-" + rnd(6) : "NHW-" + yymmdd(new Date(now() + 30 * 864e5)) + rnd(2);
  return body + "-" + checkDigits(body, DEV_SALT);
}

export function devCheck(c: string): ParsedCode {
  const [a, b, sum] = c.split("-");
  const body = a + "-" + b;
  if (checkDigits(body, DEV_SALT) !== sum) throw new Error("Mã chưa đúng. Kiểm tra lại từng ký tự hoặc nhắn Fanpage NowHanzi.");
  if (a === "NHK") return { kind: "campus" };
  const until = new Date(2000 + +b.slice(0, 2), +b.slice(2, 4) - 1, +b.slice(4, 6), 23, 59, 59).getTime();
  if (until < now()) {
    const d = new Date(until).toLocaleDateString("vi-VN");
    throw new Error(`Mã này đã hết hạn ngày ${d}. Nhắn NowHanzi để gia hạn.`);
  }
  return { kind: "web", until };
}
