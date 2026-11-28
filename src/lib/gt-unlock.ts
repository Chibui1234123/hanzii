/**
 * The one lesson-unlock rule (spec §7.6, changed 26/11): classes Nhập môn 1
 * (1–15) and Nhập môn 2 (16–30) are open for everyone. In each of them the
 * first 5 lessons are free; after that a lesson needs 2★ on the previous one
 * and the stage gate (⚔) after it, if any, must be won. Cơ sở (31–55) only
 * with the card. Card holders open every lesson that has content.
 */
export const GT_FREE = 5;
export const GT_NEED = 2;
/** first lesson of each class open to free learners */
export const GT_OPEN_CLASSES = [1, 16];
export const GT_LAST_OPEN = 30;

export interface UnlockCtx {
  has: (i: number) => boolean;
  paid: () => boolean;
  stars: (i: number) => number;
  /** true when a stage gate after lesson i exists and is not won yet */
  gateBlocks: (i: number) => boolean;
}

/** Lesson i is one of the first 5 of a free class (needs no stars). */
export function gtFreeLesson(i: number): boolean {
  if (i < 1 || i > GT_LAST_OPEN) return false;
  const start = [...GT_OPEN_CLASSES].reverse().find((s) => i >= s) ?? 1;
  return i - start < GT_FREE;
}

export function gtUnlockRule(i: number, c: UnlockCtx): boolean {
  if (!c.has(i)) return false;
  if (c.paid()) return true;
  if (i > GT_LAST_OPEN) return false;
  if (gtFreeLesson(i)) return true;
  return c.stars(i - 1) >= GT_NEED && !c.gateBlocks(i - 1);
}
