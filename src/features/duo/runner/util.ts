/** Word pool helpers and the chained read-aloud hook for teach cards. */
import { useEffect, useState } from "react";
import { GT_LESSONS } from "@/data/gt-data";
import { speak } from "@/services/tts";
import { shuffle } from "@/lib/helpers";
import type { Word } from "@/types/lesson";

export const pool = () => Object.values(GT_LESSONS).flatMap((L) => L.words);

export function others(w: Word, k: number, key: number): Word[] {
  return shuffle(pool().filter((x) => x[key] !== w[key] && x[0] !== w[0]))
    .filter((x, i, a) => a.findIndex((y) => y[key] === x[key]) === i)
    .slice(0, k);
}

/* read-along sequence: highlight + speak items one after another */
export function useReadSeq(zhs: string[], dep: unknown): number {
  const [idx, setIdx] = useState(-1);
  useEffect(() => {
    setIdx(-1);
    const timers: number[] = [];
    zhs.forEach((zh, j) => {
      timers.push(
        window.setTimeout(() => {
          setIdx(j);
          speak(zh);
          if (j === zhs.length - 1)
            timers.push(window.setTimeout(() => setIdx(-1), 1400));
        }, 300 + j * 1500),
      );
    });
    return () => timers.forEach((t) => clearTimeout(t));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dep]);
  return idx;
}
