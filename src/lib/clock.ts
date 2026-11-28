/**
 * Single source of "now" for every date-based rule (locks, prices, prize week,
 * streaks). In dev builds a QA offset can be set so dates like 30/11 or 1/12
 * can be tested without changing the computer clock:
 *   localStorage.setItem("nh:qaclock", "2026-11-30T00:00:00+07:00")
 * Remove the key to return to real time. Production ignores the key.
 */
const KEY = "nh:qaclock";

let offset = 0;

function readOffset(): number {
  if (!import.meta.env.DEV) return 0;
  try {
    const v = localStorage.getItem(KEY);
    if (!v) return 0;
    const t = Date.parse(v);
    return Number.isFinite(t) ? t - Date.now() : 0;
  } catch {
    return 0;
  }
}

offset = readOffset();

/** Milliseconds since epoch, shifted by the QA offset in dev. */
export function now(): number {
  return Date.now() + offset;
}

/** `now()` as a Date. */
export function nowDate(): Date {
  return new Date(now());
}

/** Tests only: pin the clock to a fixed time (or null to reset). */
export function setClockForTest(t: number | null): void {
  offset = t == null ? 0 : t - Date.now();
}
