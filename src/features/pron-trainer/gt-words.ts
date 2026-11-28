/**
 * Words for the pronunciation room (spec §8.1): the Giao tiếp words of the
 * class (Nhập môn 1 / Nhập môn 2 / Cơ sở), from lessons the learner has
 * opened, in lesson order, without duplicates. Split into days of 5 by the trainer.
 */
import type { Word } from "@/types/lesson";
import { GT_LESSONS } from "@/data/gt-data";
import { GT_CLASS } from "@/game/world/geometry";
import { gtUnlockedOf } from "@/features/gm/state/cards";

export function gtClassWords(cl: number): Word[] {
  const C = GT_CLASS[cl] || GT_CLASS[1];
  const out: Word[] = [];
  for (let n = C.from; n <= C.to; n++) {
    const L = GT_LESSONS[n];
    if (!L || !gtUnlockedOf(n)) continue;
    L.words.forEach((w) => {
      if (!out.some((x) => x[0] === w[0])) out.push(w);
    });
  }
  return out;
}
