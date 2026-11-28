/**
 * Weekly points, leagues, study hour (spec §14.1, §14.6, §16).
 * Weekly points = total now − total at the start of the ISO week.
 * On a new week the old week is saved to `nh:lw` before the base resets,
 * so the prize week (W49) can still be judged after it ends.
 */
import { me } from "@/game/engine/state";
import { usePlayer } from "@/stores/player";
import { usePresence } from "@/stores/presence";
import { ls } from "@/lib/storage";
import { wkId } from "@/lib/helpers";
import { nowDate } from "@/lib/clock";
import type { PlayerState } from "@/types/player";
import { COMM, type LastWeek } from "./types";

interface WeekBase {
  id: string;
  base: number;
}

export function league(p: number): [number, string, string] {
  let L = COMM.leagues[0];
  COMM.leagues.forEach((x) => {
    if (p >= x[0]) L = x;
  });
  return L;
}

/** 20:00–21:00 on the device clock. */
export function studyHour(): boolean {
  const h = nowDate().getHours();
  return h >= COMM.hour[0] && h < COMM.hour[1];
}

function sameClass(o: PlayerState): boolean {
  return o.sc === 1 && o.cl === me.cl && (o.fl || "hsk") === (me.fl || "hsk");
}

/** Classmates in my class room right now. */
export function classMates(): number {
  if (me.sc !== 1) return 0;
  let n = 0;
  usePresence.getState().others.forEach((o) => {
    if (sameClass(o)) n++;
  });
  return n;
}

/** Last week's saved points (`nh:lw`). */
export const lastWeek = (): LastWeek | null => ls.getJSON<LastWeek | null>("nh:lw", null);

/**
 * Roll the week if needed (call before adding points) and return this
 * week's points.
 */
export function wkPoints(): number {
  const id = wkId();
  const points = usePlayer.getState().points;
  let w = ls.getJSON<WeekBase | null>("nh:wk", null);
  if (!w || w.id !== id) {
    if (w) ls.setJSON("nh:lw", { wk: w.id, wp: Math.max(0, points - w.base) } satisfies LastWeek);
    w = { id, base: points };
    ls.setJSON("nh:wk", w);
  }
  return Math.max(0, points - w.base);
}
