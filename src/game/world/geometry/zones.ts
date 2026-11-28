/** Which zone a point is in, zone names and "Vào" button labels (spec §3). */
import { ARC_SPOTS, BOOTHS, FENCE_X, HONOR, HOP } from "./arcade";
import { BUILD, CLASS_DOORS, OX, PLAZA, POND } from "./campus";
import { GT_CLASS, GT_ONLY } from "./core";

export const NPC_CAMPUS = { x: 592 + OX, y: 712 };

export function zoneOf(x: number, y: number): string {
  for (const b of BOOTHS) if (Math.hypot(x - b.fx, y - b.fy) < 52) return b.id;
  for (const p of ARC_SPOTS) if (Math.hypot(x - p.x, y - p.y) < p.r) return p.id;
  if (x >= HOP.x1 && x <= HOP.x2 && y >= HOP.y1 && y <= HOP.y2) return "g6";
  if (Math.hypot(x - HONOR.x, y - (HONOR.y + HONOR.h + 20)) < 62) return "vang";
  if (Math.hypot(x - NPC_CAMPUS.x, y - NPC_CAMPUS.y) < 70) return "ai";
  if (((x - POND.x) / (POND.rx + 34)) ** 2 + ((y - POND.y) / (POND.ry + 26)) ** 2 < 1) return "ho";
  for (const dr of CLASS_DOORS) if (Math.hypot(x - dr.x, y - (BUILD[0].dy + 30)) < 52) return "lop" + dr.lv;
  for (const b of BUILD) if (!b.doors && Math.hypot(x - b.dx, y - (b.dy + 30)) < 85) return b.id;
  if (Math.hypot(x - PLAZA.x, y - PLAZA.y) < PLAZA.r + 20) return "san";
  if (x > FENCE_X) return "choi";
  if (y > 860) return "cong";
  return "khuon";
}

export const ZONES: Record<string, string> = {
  g1: "Gian Nối từ", g2: "Gian Ghép chữ", g3: "Gian Xếp câu", g4: "Gian Nghe thanh điệu",
  vang: "Bảng vàng thành tích", vinh: "Nhà vinh danh 光荣堂", choi: "Khu vui chơi",
  lop1: "Lớp 1 – HSK 1 / Nhập môn 1", lop2: "Lớp 2 – HSK 2 / Nhập môn 2",
  lop3: "Lớp 3 – HSK 3 / Cơ sở", ho: "Hồ sen 荷塘", cd: "Trước Nhà sinh hoạt",
  ai: "Gặp Thầy Vương", lop: "Trước lớp học", thu: "Trước thư viện",
  am: "Trước phòng phát âm", tuvan: "Văn phòng tuyển sinh", san: "Sân trường",
  cong: "Cổng trường", khuon: "Khuôn viên",
};

export const ENTER: Record<string, string> = {
  g1: "Chơi Nối từ", g2: "Chơi Ghép chữ", g3: "Chơi Xếp câu", g4: "Chơi Nghe thanh điệu",
  vang: "Xem bảng thành tích", vinh: "Xem bảng thành tích",
  lop1: "Vào lớp 1", lop2: "Vào lớp 2", lop3: "Vào lớp 3",
  ai: "Hỏi Thầy Vương", ho: "Đọc bia hồ sen", lop: "Vào lớp học",
  thu: "Vào thư viện", am: "Vào phòng phát âm", tuvan: "Vào văn phòng tuyển sinh", cd: "Vào Nhà sinh hoạt",
};

if (GT_ONLY) {
  [1, 2, 3].forEach((l) => {
    ZONES["lop" + l] = "Trước lớp " + GT_CLASS[l].name;
    ENTER["lop" + l] = "Vào lớp " + GT_CLASS[l].name;
  });
}
