/** Pure 60-second rules (spec §13.2–13.3, §13.6). */

export const ARC_DUR = 60;
export const ARC_LIVES = 3;
export const ARC_TIX_PER = 50;
export const ARC_SPIN_COST = 5;

/** Multiplier = min(4, 1 + ⌊streak / 3⌋). */
export const mult = (streak: number) => Math.min(4, 1 + Math.floor(streak / 3));

/** Speed level = min(3, ⌊seconds played / 15⌋). */
export const speedLevel = (sec: number) => Math.min(3, Math.floor(Math.max(0, sec) / 15));

/** Tickets earned = ⌊score / 50⌋. */
export const ticketsFor = (score: number) => Math.floor(score / ARC_TIX_PER);

/** Per-level timings, index = speed level 0..3. */
export const T = {
  ghepQuestion: [8, 7, 6, 5],
  toneQuestion: [6, 5, 4, 3.5],
  balloonEvery: [1.05, 0.9, 0.75, 0.6],
  whackEvery: [0.8, 0.65, 0.53, 0.43],
  whackStay: [1.6, 1.35, 1.1, 0.9],
};

/** Balloon rise speed in px/s: (48 + 26 × level) ± 15 %. */
export const balloonSpeed = (lv: number, rnd = Math.random()) => (48 + 26 * lv) * (0.85 + 0.3 * rnd);

/** Lucky wheel slices with weights (sum 100). */
export const WHEEL: { label: string; w: number; kind: "xu" | "tix" | "freeze" | "sun"; n: number }[] = [
  { label: "+10 xu", w: 28, kind: "xu", n: 10 },
  { label: "+3 vé", w: 16, kind: "tix", n: 3 },
  { label: "+20 xu", w: 20, kind: "xu", n: 20 },
  { label: "Đóng băng", w: 8, kind: "freeze", n: 1 },
  { label: "+50 xu", w: 8, kind: "xu", n: 50 },
  { label: "+5 vé", w: 9, kind: "tix", n: 5 },
  { label: "Kính râm", w: 6, kind: "sun", n: 1 },
  { label: "+100 xu", w: 5, kind: "xu", n: 100 },
];

/** Pick a wheel slice index from a random number in [0,1). */
export function pickSlice(r: number): number {
  let x = r * WHEEL.reduce((a, s) => a + s.w, 0);
  for (let i = 0; i < WHEEL.length; i++) {
    x -= WHEEL[i].w;
    if (x < 0) return i;
  }
  return WHEEL.length - 1;
}
