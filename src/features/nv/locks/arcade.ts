/**
 * Khu vui chơi opens for everyone when the whole school reaches 10.000 points
 * (spec §6.4). X = sum of every learner's total points (one row each, me
 * included). Checked every 4 s while the lock box is open or the learner is
 * near the arcade, otherwise every 30 s. Once reached: `nh:arcopen = 1` and it
 * never locks again on this device.
 */
import { create } from "zustand";
import { ls } from "@/lib/storage";
import { toast } from "@/stores/ui";
import { usePlayer } from "@/stores/player";
import { getSupabase } from "@/services/supabase";
import { callHook } from "@/services/hooks";

export const ARC_GOAL = 10000;
const OPEN_KEY = "nh:arcopen";

interface ArcStore {
  total: number;
  open: boolean;
  fast: boolean;
  near: boolean;
  set(p: Partial<Omit<ArcStore, "set">>): void;
}

export const useArc = create<ArcStore>((set) => ({
  total: 0,
  open: ls.get(OPEN_KEY) === "1",
  fast: false,
  near: false,
  set: (p) => set(p),
}));

/** Total from the server (RPC) or, if missing, from the rows we can see. */
async function fetchTotal(): Promise<number> {
  const db = getSupabase();
  if (db) {
    const { data, error } = await db.rpc("school_total");
    if (!error && data != null) return Math.max(Number(data) || 0, usePlayer.getState().points);
  }
  const docs = callHook<{ id: string; total_points: number }[]>("commDocs") || [];
  const sum = docs.reduce((a, d) => a + (Number(d.total_points) || 0), 0);
  return Math.max(sum, usePlayer.getState().points);
}

export async function refreshArc(): Promise<void> {
  if (useArc.getState().open) return;
  const total = await fetchTotal();
  useArc.getState().set({ total });
  if (total >= ARC_GOAL) {
    ls.set(OPEN_KEY, "1");
    useArc.getState().set({ open: true });
    toast("🎉 Cả trường đã đạt 10.000 điểm! Khu vui chơi đã mở cho mọi người.");
    callHook("nvPaint");
  }
}

/** Poll faster while the lock box is open… */
export const setArcFast = (fast: boolean) => useArc.getState().set({ fast });
/** …or while the learner is near the arcade. */
export function setArcNear(near: boolean): void {
  if (useArc.getState().near !== near) useArc.getState().set({ near });
}

let last = 0;
setInterval(() => {
  const { open, fast, near } = useArc.getState();
  if (open || !usePlayer.getState().entered) return;
  const gap = fast || near ? 4000 : 30000;
  if (Date.now() - last < gap) return;
  last = Date.now();
  void refreshArc();
}, 1000);

export const arcOpen = () => useArc.getState().open;
