/**
 * Calendar helpers for the campus rules (spec §6.2, §6.5, §14.6, §16).
 * - Device local time: area locks (SOON_AT), study hour, ISO week, streak.
 * - Vietnam time (UTC+7): card price deadline and the 1/12 price change.
 */
import { now } from "./clock";

const VN_OFFSET_MS = 7 * 3600 * 1000;

/** Date parts of `t` in Vietnam time (UTC+7), independent of device zone. */
export function vnParts(t = now()): { y: number; m: number; d: number; h: number } {
  const v = new Date(t + VN_OFFSET_MS);
  return { y: v.getUTCFullYear(), m: v.getUTCMonth() + 1, d: v.getUTCDate(), h: v.getUTCHours() };
}

/** Epoch ms of a Vietnam wall-clock moment (month is 1-based). */
export function vnTime(y: number, m: number, d: number, h = 0, min = 0): number {
  return Date.UTC(y, m - 1, d, h, min) - VN_OFFSET_MS;
}

/** Epoch ms of a device-local wall-clock moment (month is 1-based). */
export function localTime(y: number, m: number, d: number, h = 0, min = 0): number {
  return new Date(y, m - 1, d, h, min).getTime();
}

/** Whole days left until `deadline` (rounded up, never below 0). */
export function daysLeft(deadline: number, t = now()): number {
  return Math.max(0, Math.ceil((deadline - t) / 86400000));
}

/** ISO week id "YYYY-Www" in device local time. */
export function isoWeek(t = now()): string {
  const d = new Date(t);
  const u = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = (u.getUTCDay() + 6) % 7;
  u.setUTCDate(u.getUTCDate() - day + 3);
  const y = u.getUTCFullYear();
  const firstThu = new Date(Date.UTC(y, 0, 4));
  firstThu.setUTCDate(firstThu.getUTCDate() - ((firstThu.getUTCDay() + 6) % 7) + 3);
  const wk = 1 + Math.round((u.getTime() - firstThu.getTime()) / 604800000);
  return `${y}-W${String(wk).padStart(2, "0")}`;
}

/** Next Sunday 23:59:59.999 local (end of the current ISO week). */
export function weekEnd(t = now()): number {
  const d = new Date(t);
  const add = (7 - d.getDay()) % 7;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + add, 23, 59, 59, 999).getTime();
}
