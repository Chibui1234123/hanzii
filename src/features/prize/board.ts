/**
 * Prize standings (spec §16). Server RPC `prize_board` when migrated, else the
 * rows this browser can see (presence + `hv` cache). Before 30/11 the tab
 * shows the current week (trial run, no money).
 */
import { useEffect, useState } from "react";
import { getSupabase } from "@/services/supabase";
import { callHook } from "@/services/hooks";
import { wkId } from "@/lib/helpers";
import type { HvDoc } from "@/features/social/community/types";
import { PRIZE, prizeState } from "./state";
import type { PrizeRow } from "./split";
import { useSocial } from "../social/community/types";

/** Weekly points of a row for `wk`, using `lw` once the row moved on. */
function wpFor(d: HvDoc, wk: string): number {
  if (d.week === wk) return Number(d.week_points) || 0;
  if (d.lw?.wk === wk) return Number(d.lw.wp) || 0;
  return 0;
}

function localRows(wk: string): PrizeRow[] {
  const docs = callHook<HvDoc[]>("commDocs") || [];
  return docs.map((d) => ({ id: d.id, name: d.nickname || "Học viên", wp: wpFor(d, wk), vip: !!d.vip })).filter((r) => r.wp > 0);
}

async function serverRows(): Promise<PrizeRow[] | null> {
  const db = getSupabase();
  if (!db) return null;
  const { data, error } = await db.rpc("prize_board", { p_wk: PRIZE.week });
  if (error || !Array.isArray(data)) return null;
  return (data as { id: string; nickname: string; wp: number; vip: boolean }[]).map((r) => ({
    id: r.id,
    name: r.nickname || "Học viên",
    wp: Number(r.wp) || 0,
    vip: r.vip,
  }));
}

/**
 * Rows for the prize tab. Server rows are reloaded every 30 s; the rows this
 * browser sees (me + online players) are merged on every peer update, so a
 * classmate's new points show at once.
 */
export function usePrizeRows(): PrizeRow[] {
  useSocial((s) => s.seq);
  const [server, setServer] = useState<PrizeRow[] | null>(null);
  useEffect(() => {
    let live = true;
    const load = async () => {
      const r = prizeState() === "before" ? null : await serverRows();
      if (live) setServer(r);
    };
    void load();
    const t = setInterval(load, 30000);
    return () => {
      live = false;
      clearInterval(t);
    };
  }, []);
  const wk = prizeState() === "before" ? wkId() : PRIZE.week;
  const map = new Map<string, PrizeRow>();
  // from 30/11 the prize is ranked by server numbers only; live rows only before it or if the server is down
  const local = prizeState() === "before" || !server ? localRows(wk) : [];
  [...(server || []), ...local].forEach((r) => {
    const old = map.get(r.id);
    if (!old || r.wp > old.wp) map.set(r.id, r);
  });
  return [...map.values()];
}
