/** Duel helpers: invite token, seeded sets, 4-character room code, TD- beat-my-score code (spec §13.5). */
import { seededRand } from "@/lib/helpers";
import { ls } from "@/lib/storage";
import { TD_G, type TdTarget } from "./state";

/** community.js `myTok` — the invite token (`nh:tok`, shared with social). */
export const myTok: string = (() => {
  let t = ls.get("nh:tok");
  if (!t) {
    t = Math.random().toString(36).slice(2, 10);
    ls.set("nh:tok", t);
  }
  return t;
})();

/* ================= helpers ================= */

/** td.js `tdSeeded` — deterministic Math.random during game mount. */
export function tdSeeded(seed: number, fn: () => void): void {
  const R = Math.random;
  Math.random = seededRand((seed >>> 0) || 7);
  try {
    fn();
  } finally {
    Math.random = R;
  }
}

export function tdNewSeed(): number {
  return Math.floor(Math.random() * 60000000) + 1;
}

export function tdRoomCode(): string {
  const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 4; i++) s += A[Math.floor(Math.random() * A.length)];
  return s;
}

export function tdSec(ms: number | undefined): number {
  return Math.max(0, Math.round((ms || 0) / 1000));
}

export function tdBetter(a: { ok: number; ms?: number }, b: { ok: number; ms?: number }): boolean {
  return a.ok !== b.ok ? a.ok > b.ok : (a.ms || 0) < (b.ms || 0);
}

/* ================= mã vượt điểm ================= */

export function tdChk(s: string): string {
  let n = 0;
  for (const c of s) n = (n * 7 + c.charCodeAt(0)) % 36;
  return n.toString(36).toUpperCase();
}

export function tdEncode(id: string, lv: number, seed: number, ok: number, tot: number, ms: number): string {
  const body = `${TD_G.indexOf(id as (typeof TD_G)[number])}${lv}${seed.toString(36).toUpperCase().padStart(5, "0")}${Math.min(9, ok)}${Math.min(9, tot)}${Math.min(1295, tdSec(ms)).toString(36).toUpperCase().padStart(2, "0")}`;
  return `TD-${body.slice(0, 7)}-${body.slice(7)}${tdChk(body)}`;
}

export function tdDecode(code: string): (TdTarget & { id: string; lv: number; seed: number }) | null {
  let s = String(code || "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
  if (s.startsWith("TD")) s = s.slice(2);
  if (s.length !== 12) return null;
  const body = s.slice(0, 11);
  if (tdChk(body) !== s[11]) return null;
  const gi = +body[0],
    lv = +body[1],
    seed = parseInt(body.slice(2, 7), 36),
    ok = +body[7],
    tot = +body[8],
    sec = parseInt(body.slice(9, 11), 36);
  if (!(gi >= 0 && gi < 4) || !(lv >= 1 && lv <= 3) || !seed || !(tot >= 1)) return null;
  return { id: TD_G[gi], lv, seed, ok, tot, ms: sec * 1000 };
}
