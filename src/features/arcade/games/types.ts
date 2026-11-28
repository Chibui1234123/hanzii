import type { Word } from "@/types/lesson";
import type { RunApi } from "../useArcRun";

/** Props every 60-second game receives. */
export interface GameProps {
  pool: Word[];
  api: RunApi;
  cl: number;
}

/** Random item. */
export const pick = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)];

/** Click position in % of an element, for floating points. */
export function pctAt(el: HTMLElement | null, e: { clientX: number; clientY: number }): { x: number; y: number } {
  const r = el?.getBoundingClientRect();
  if (!r || !r.width) return { x: 50, y: 50 };
  return { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 };
}
