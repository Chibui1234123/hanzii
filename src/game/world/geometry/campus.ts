/** School buildings, doors, plaza, trees, pond, rocks, lanterns (spec §5). */


export interface Building {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  wall: number;
  roof: string;
  zh: string;
  vi: string;
  dx: number;
  dy: number;
  doors?: { lv: number; x: number }[];
}

export const BUILD_BASE: Array<Omit<Building, "dx" | "dy"> & { dx?: number; dy?: number }> = [
  { id: "lop", x: 500, y: 96, w: 400, h: 214, wall: 60, roof: "#B3261E", zh: "教室", vi: "Giảng đường" },
  { id: "thu", x: 70, y: 140, w: 380, h: 170, wall: 56, roof: "#2F6B5E", zh: "图书馆", vi: "Thư viện" },
  { id: "am", x: 990, y: 142, w: 300, h: 170, wall: 50, roof: "#24395E", zh: "发音室", vi: "Phòng phát âm" },
  { id: "tuvan", x: 100, y: 612, w: 330, h: 108, wall: 50, roof: "#B3261E", zh: "咨询台", vi: "Tuyển sinh" },
  { id: "cd", x: 950, y: 641, w: 350, h: 88, wall: 44, roof: "#B3261E", zh: "社团中心", vi: "Nhà sinh hoạt" },
];

/** dịch cả khuôn viên sang phải cho cân với khu vui chơi */
export const OX = 40;

export const BUILD: Building[] = BUILD_BASE.map((b) => {
  const x = b.x + OX;
  return { ...b, x, dx: x + b.w / 2, dy: b.y + b.h + b.wall } as Building;
});
BUILD[0].doors = [
  { lv: 1, x: 590 + OX },
  { lv: 2, x: 700 + OX },
  { lv: 3, x: 810 + OX },
];
export const CLASS_DOORS = BUILD[0].doors!;

export const PLAZA = { x: 700 + OX, y: 610, r: 125 };

export interface Tree {
  x: number;
  y: number;
  r: number;
  k?: string;
}

export const TREES: Tree[] = [
  { x: 72, y: 440, r: 40 }, { x: 470, y: 900, r: 44 }, { x: 930, y: 900, r: 44 },
  { x: 120, y: 900, r: 50 }, { x: 1280, y: 900, r: 50 }, { x: 540, y: 520, r: 36 },
  { x: 845, y: 530, r: 32 }, { x: 985, y: 545, r: 38 }, { x: 1385, y: 690, r: 30 },
  { x: 1420, y: 470, r: 26 }, { x: 52, y: 80, r: 44 }, { x: 470, y: 66, r: 34 },
  { x: 930, y: 66, r: 34 }, { x: 1380, y: 84, r: 46 }, { x: 40, y: 300, r: 36 },
  { x: 476, y: 690, r: 34 }, { x: 1350, y: 600, r: 22 },
];
["lieu", "tron", "dao", "tron", "dao", "dao", "dao", "tron", "tron", "tron", "tron", "tron", "dao", "tron", "tron", "tron", "tron"].forEach(
  (k, i) => {
    if (TREES[i]) TREES[i].k = k;
  },
);

export const POND = { x: 265 + OX, y: 512, rx: 96, ry: 50 };
export const BRIDGE_Y = POND.y + 16;
export const BRIDGE_HW = 14;

export const ROCKS: [number, number][] = [
  [470, 600], [1330, 520], [1010, 890], [388, 872], [1110, 850], [160, 700],
];
export const LANTERNS: [number, number][] = [
  [640, 500], [760, 500], [640, 720], [760, 720], [640, 880], [760, 880],
  [452, 470], [880, 470], [1480, 520], [1830, 520], [1480, 880], [1830, 880],
];
TREES.forEach((t) => {
  if (t.x < 1340) t.x += OX;
});
ROCKS.forEach((r) => {
  if (r[0] < 1340) r[0] += OX;
});
LANTERNS.forEach((l) => {
  if (l[0] < 1340) l[0] += OX;
});
