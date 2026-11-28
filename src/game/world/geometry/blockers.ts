/** Walking obstacles and collision test (spec §3). */
import { ARCH, BALLOONS, BOOTHS, CAROUSEL, FENCE_X, GATE, HONOR } from "./arcade";
import { BRIDGE_Y, BUILD, OX, PLAZA, POND, TREES } from "./campus";
import { H, R, W } from "./core";

export type Blocker =
  | { t: "r"; x: number; y: number; w: number; h: number }
  | { t: "c"; x: number; y: number; r: number }
  | { t: "e"; x: number; y: number; rx: number; ry: number; br?: number; by?: number };

export const blockers: Blocker[] = [
  { t: "e", x: POND.x, y: POND.y, rx: POND.rx, ry: POND.ry, br: 11, by: BRIDGE_Y },
  ...BUILD.map((b): Blocker => ({ t: "r", x: b.x, y: b.y, w: b.w, h: b.h + b.wall - 8 })),
  { t: "c", x: PLAZA.x, y: PLAZA.y, r: 36 },
  ...TREES.map((t): Blocker => ({ t: "c", x: t.x, y: t.y + t.r * 0.25, r: t.r * 0.32 })),
  { t: "c", x: 612 + OX, y: 960, r: 16 },
  { t: "c", x: 788 + OX, y: 960, r: 16 },
  { t: "c", x: 592 + OX, y: 712, r: 12 },
  ...BOOTHS.map((b): Blocker => ({ t: "r", x: b.x, y: b.y, w: b.w, h: b.h })),
  { t: "c", x: CAROUSEL.x, y: CAROUSEL.y, r: CAROUSEL.r - 4 },
  { t: "c", x: BALLOONS.x, y: BALLOONS.y, r: 14 },
  { t: "r", x: HONOR.x - HONOR.w / 2, y: HONOR.y + HONOR.h - 14, w: HONOR.w, h: 8 },
  { t: "c", x: ARCH.x, y: ARCH.y1, r: 9 },
  { t: "c", x: ARCH.x, y: ARCH.y2, r: 9 },
  // white fence left of the arcade: solid except the arch gate (spec §5)
  { t: "r", x: FENCE_X - 4, y: 44, w: 8, h: GATE.y1 - 44 - 10 },
  { t: "r", x: FENCE_X - 4, y: GATE.y2 + 10, w: 8, h: 1000 - GATE.y2 - 10 },
];

export function blocked(x: number, y: number): boolean {
  if (x < 44 + R || x > W - 44 - R || y < 44 + R || y > H - 46) return true;
  if (y > 935 && (x < 620 + OX || x > 780 + OX)) return true;
  for (const b of blockers) {
    if (b.t === "r") {
      const cx = Math.max(b.x, Math.min(x, b.x + b.w));
      const cy = Math.max(b.y, Math.min(y, b.y + b.h));
      if ((x - cx) ** 2 + (y - cy) ** 2 < R * R) return true;
    } else if (b.t === "e") {
      if (b.br && b.by != null && Math.abs(y - b.by) < b.br) continue;
      if (((x - b.x) / (b.rx + R)) ** 2 + ((y - b.y) / (b.ry + R)) ** 2 < 1) return true;
    } else if ((x - b.x) ** 2 + (y - b.y) ** 2 < (b.r + R) ** 2) return true;
  }
  return false;
}
