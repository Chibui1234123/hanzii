/**
 * Mutable duel session shared by the Thách đấu modules (spec §13.5).
 * Kept in one object so every module can update it (ES module bindings
 * cannot be reassigned from another file).
 */
import type { TdState } from "./state";

export interface TdGame {
  id: string;
  t0: number;
  onDone: (r: { ok: number; total: number; ms: number }) => void;
}

export const tds: {
  /** current duel (td.js `TD`) */
  td: TdState | null;
  /** running duel game (td.js `TDG`) */
  g: TdGame | null;
  tick: ReturnType<typeof setInterval> | null;
  bot: ReturnType<typeof setTimeout> | null;
  sendT: number;
} = { td: null, g: null, tick: null, bot: null, sendT: 0 };

/** Current duel state — read-only accessor for the views. */
export const getTd = () => tds.td;
