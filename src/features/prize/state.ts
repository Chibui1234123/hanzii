/**
 * Weekly top-3 cash prize (spec §16): only once, ISO week 2026-W49
 * = Mon 30/11/2026 00:00 → Sun 6/12/2026 23:59 (device time).
 * States: before (< 30/11) · live (30/11–6/12) · result (7/12–13/12) · hidden (≥ 14/12).
 */
import { now } from "@/lib/clock";
import { localTime } from "@/lib/time";

export const PRIZE = {
  week: "2026-W49",
  amounts: [300000, 200000, 100000],
  start: localTime(2026, 11, 30, 0, 0),
  /** Monday after the week (results open) */
  end: localTime(2026, 12, 7, 0, 0),
  /** tab hidden from this moment */
  hide: localTime(2026, 12, 14, 0, 0),
  claimDays: 7,
};

export type PrizeState = "before" | "live" | "result" | "hidden";

export function prizeState(t = now()): PrizeState {
  if (t < PRIZE.start) return "before";
  if (t < PRIZE.end) return "live";
  if (t < PRIZE.hide) return "result";
  return "hidden";
}

/** "Còn d ngày h giờ" until Sunday 23:59 of the prize week. */
export function timeLeft(t = now()): string {
  const ms = Math.max(0, PRIZE.end - t);
  const d = Math.floor(ms / 86400000);
  const h = Math.floor((ms % 86400000) / 3600000);
  return `Còn ${d} ngày ${h} giờ (Chủ nhật 23:59)`;
}
