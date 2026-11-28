/** Khu vui chơi layout: booths, wheel, balloons, honour board, arch, benches (spec §5, §13). */
import { OX } from "./campus";

export interface Booth {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  col: string;
  zh: string;
  vi: string;
  fx: number;
  fy: number;
}

export const BOOTHS: Booth[] = [
  { id: "g1", x: 1475, y: 180, w: 120, h: 120, col: "#EA0000", zh: "连连看", vi: "Nối từ" },
  { id: "g2", x: 1715, y: 180, w: 120, h: 120, col: "#050349", zh: "拼汉字", vi: "Ghép chữ" },
  { id: "g3", x: 1475, y: 560, w: 120, h: 120, col: "#2E7D4F", zh: "排句子", vi: "Xếp câu" },
  { id: "g4", x: 1715, y: 560, w: 120, h: 120, col: "#B7791F", zh: "听声调", vi: "Nghe thanh điệu" },
].map((b) => ({ ...b, fx: b.x + b.w / 2, fy: b.y + b.h + 26 }));

export const CAROUSEL = { x: 1655, y: 240, r: 44 };
export const BALLOONS = { x: 1655, y: 615 };
export const HONOR = { x: 1125 + OX, y: 470, w: 184, h: 132 };
export const ARCH = { x: 1448, y1: 380, y2: 480 };
export const BENCHES: [number, number, number][] = [
  [560 + OX, 610, 1],
  [840 + OX, 610, 1],
  [700 + OX, 745, 0],
];

/* ---- fence and gate (spec §5): x = 1465, arch gate between y 380 and 480 ---- */
export const FENCE_X = 1465;
export const GATE = { y1: 380, y2: 480 };

/** Spots of the booths that are not buildings (spec §5, §13): stand within r. */
export const ARC_SPOTS: { id: string; x: number; y: number; r: number }[] = [
  { id: "quay", x: CAROUSEL.x, y: CAROUSEL.y + CAROUSEL.r + 26, r: 44 },
  { id: "g5", x: BALLOONS.x, y: BALLOONS.y + 40, r: 44 },
];

/** Đập chữ hopscotch (spec §5): stand inside this box. */
export const HOP = { x1: 1588, x2: 1768, y1: 862, y2: 950 };
