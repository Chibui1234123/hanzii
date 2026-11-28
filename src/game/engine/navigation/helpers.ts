/** Small helpers: taken seats, class names. */
import { me } from "../state";
import { GT_ONLY, GT_CLASS } from "@/game/world/geometry";
import { usePresence } from "@/stores/presence";

/* ---------- helpers ---------- */
export function takenSeats(): Set<number> {
  const t = new Set<number>();
  usePresence.getState().others.forEach((o) => {
    if (o.sc === 1 && o.cl === me.cl && (o.fl || "hsk") === (me.fl || "hsk") && o.seat >= 0) t.add(o.seat);
  });
  return t;
}

export function lvName(lv: number): string {
  return GT_ONLY ? gtClassName(lv) : "HSK " + lv;
}

export function gtClassName(cl: number): string {
  return GT_CLASS[cl]?.name || "Lớp " + cl;
}
