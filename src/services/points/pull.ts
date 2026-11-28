/**
 * At login (plan 22.2): the server's points are the truth on every device.
 * Sends anything still queued, then takes the server total and marks every
 * award the account already got (any device) as done in `nh:ledger`.
 */
import { getSupabase } from "../supabase";
import { emitHook } from "../hooks";
import { detectServerPoints, flushAwards, loadQ } from "./award";

export async function pullPoints(uid: string): Promise<void> {
  const db = getSupabase();
  if (!db || !(await detectServerPoints())) return;
  await flushAwards();
  const [{ data: row }, { data: keys }] = await Promise.all([
    db.from("hv").select("total_points").eq("id", uid).maybeSingle(),
    db.from("points_ledger").select("key").eq("uid", uid).not("key", "like", "legacy:%").limit(10000),
  ]);
  if (keys?.length) {
    let L: Record<string, number> = {};
    try {
      L = JSON.parse(localStorage.getItem("nh:ledger") || "{}") as Record<string, number>;
    } catch {
      /* broken → rebuilt from the server */
    }
    (keys as { key: string }[]).forEach((k) => (L[k.key] = 1));
    localStorage.setItem("nh:ledger", JSON.stringify(L));
  }
  const total = (row as { total_points?: number } | null)?.total_points;
  if (typeof total === "number" && !loadQ().length) emitHook("pointsTotal", total);
}
