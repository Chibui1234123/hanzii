/**
 * Arcade saved state (spec §13.2, §13.6, §20): personal best `nh:arcbest`,
 * my weekly record per booth `nh:arcwk` (published as `hv.ab`), tickets
 * `nh:tix`, spins used today `nh:spin:<date>`.
 */
import { ls } from "@/lib/storage";
import { dstr, wkId } from "@/lib/helpers";
import { emitHook } from "@/services/hooks";
import { permActive } from "@/services/entitlement";
import type { ArcId } from "./data";
import type { HvDoc } from "@/features/social/community/types";

export const bests = () => ls.getJSON<Record<string, number>>("nh:arcbest", {}) || {};
export const weekRecs = () => ls.getJSON<Record<string, { wk: string; s: number }>>("nh:arcwk", {}) || {};
export const tickets = () => Number(ls.get("nh:tix")) || 0;

export function addTickets(n: number): void {
  ls.set("nh:tix", String(Math.max(0, tickets() + n)));
}

/** Save a finished run; returns whether it beat my personal best. */
export function saveRun(id: ArcId, score: number): boolean {
  const B = bests();
  const isBest = score > (B[id] || 0);
  if (isBest) ls.setJSON("nh:arcbest", { ...B, [id]: score });
  const W = weekRecs();
  const wk = wkId();
  if (W[id]?.wk !== wk || score > W[id].s) {
    ls.setJSON("nh:arcwk", { ...W, [id]: { wk, s: score } });
    emitHook("commSync"); // publish `ab` so everyone sees weekly records
  }
  return isBest;
}

/** Weekly record holder of a booth from everyone's `hv.ab` (spec §13.1). */
export function weekHolder(id: ArcId, docs: HvDoc[]): { name: string; s: number } | null {
  const wk = wkId();
  let best: { name: string; s: number } | null = null;
  docs.forEach((d) => {
    const r = d.ab?.[id];
    if (r && r.wk === wk && (!best || r.s > best.s)) best = { name: d.nickname || "Học viên", s: r.s };
  });
  return best;
}

/** Free spins per day: 1, card holders 2 (spec §13.6). */
export const freeSpinsPerDay = () => (permActive() ? 2 : 1);
const spinKey = () => "nh:spin:" + dstr();
export const spinsUsed = () => Number(ls.get(spinKey())) || 0;
export const freeSpinsLeft = () => Math.max(0, freeSpinsPerDay() - spinsUsed());
export const consumeFreeSpin = () => ls.set(spinKey(), String(spinsUsed() + 1));
