/**
 * Rewards of a 60-second run (spec §13.2, §14.2):
 * tickets = ⌊score/50⌋; +5 the first play of each game per day (same key as
 * untimed practice); +3 for a new personal best (once per booth per day).
 */
import { dstr } from "@/lib/helpers";
import { usePlayer } from "@/stores/player";
import { ARC, type ArcId } from "./data";
import { ticketsFor } from "./rules";
import { addTickets, saveRun, tickets } from "./store";

/** Ledger key shared with "Luyện không tính giờ" (features/games). */
export const PLAY_KEY: Record<ArcId, string> = { g1: "match", g2: "build", g3: "order", g4: "tone", g5: "balloon", g6: "whack" };

export interface RunResult {
  score: number;
  correct: number;
  best: number;
  tix: number;
  tixNow: number;
  record: boolean;
}

export function finishRun(id: ArcId, score: number, correct: number, bestStreak: number): RunResult {
  const tix = ticketsFor(score);
  if (tix) addTickets(tix);
  const record = score > 0 && saveRun(id, score);
  const award = usePlayer.getState().award;
  award(`game:${PLAY_KEY[id]}:${dstr()}`, 5, `chơi ${ARC[id].name}`);
  if (record) award(`arcbest:${id}:${dstr()}`, 3, `kỷ lục mới ở ${ARC[id].name}`);
  return { score, correct, best: bestStreak, tix, tixNow: tickets(), record };
}
