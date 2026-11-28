/**
 * Voice preloading for lessons (spec §19): whenever a lesson is opened
 * (lesson page, Thử thách, Nhiệm vụ) the packs holding its words and dialogue
 * lines are loaded in the background.
 */
import { useGt } from "@/stores/gt";
import { GT_LESSONS } from "@/data/gt-data";
import { preloadTexts } from "@/services/tts";

/** Texts a lesson can read aloud: new words + dialogue lines. */
export function lessonTexts(n: number): string[] {
  const L = GT_LESSONS[n];
  if (!L) return [];
  const words = L.words.map((w) => w[0]);
  const lines = L.dialog.flatMap((sc) => sc.lines.map((l) => l[2]));
  return [...words, ...lines];
}

let last = 0;
useGt.subscribe((s) => {
  if (!s.cur || s.cur === last) return;
  last = s.cur;
  void preloadTexts(lessonTexts(s.cur));
});
