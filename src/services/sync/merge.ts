/**
 * Merge two progress copies when both devices changed since the last sync.
 * Rules: points add up (`nh:pts` = other copy + what this device earned since the
 * last sync; max when that is unknown), a paid award is never paid again
 * (`nh:ledger` union), visit days / badges / seen lessons are united; every
 * other key takes the value from the newer copy.
 */
import type { Snapshot } from "./keys";

type Json = string | number | boolean | null | Json[] | { [k: string]: Json };

const parse = (v: string | undefined): Json | undefined => {
  if (v == null) return undefined;
  try {
    return JSON.parse(v) as Json;
  } catch {
    return v;
  }
};

/** Deep union: objects key by key, arrays without duplicates, numbers max, else newer. */
export function unite(a: Json | undefined, b: Json | undefined): Json | undefined {
  if (a === undefined) return b;
  if (b === undefined) return a;
  if (Array.isArray(a) && Array.isArray(b)) {
    const seen = new Set<string>();
    return [...a, ...b].filter((x) => {
      const k = JSON.stringify(x);
      return seen.has(k) ? false : (seen.add(k), true);
    });
  }
  if (a && b && typeof a === "object" && typeof b === "object" && !Array.isArray(a) && !Array.isArray(b)) {
    const out: { [k: string]: Json } = { ...a };
    Object.keys(b).forEach((k) => (out[k] = unite(a[k], b[k]) as Json));
    return out;
  }
  if (typeof a === "number" && typeof b === "number") return Math.max(a, b);
  return b;
}

/** Keys merged by union instead of "newer wins". */
const UNION = new Set(["nh:ledger", "nh:stats", "nh:gt", "nh:ms", "nh:gates", "nh:cards", "nh:greeted", "nh:arcbest", "nh:rp"]);

/**
 * `newer` wins on conflicts; union keys are united. `basePts` = the points both
 * copies had at the last sync, so the gains of both devices are added.
 */
export function mergeSnapshots(older: Snapshot, newer: Snapshot, basePts?: number): Snapshot {
  const out: Snapshot = { ...older, ...newer };
  UNION.forEach((k) => {
    const v = unite(parse(older[k]), parse(newer[k]));
    if (v !== undefined) out[k] = typeof v === "string" ? v : JSON.stringify(v);
  });
  const a = Number(older["nh:pts"]) || 0;
  const b = Number(newer["nh:pts"]) || 0;
  const pts = basePts != null && basePts <= a ? a + Math.max(0, b - basePts) : Math.max(a, b);
  if (pts) out["nh:pts"] = String(pts);
  return out;
}
