/**
 * Khu vui chơi booths (spec §13). g1–g4 have 60 s + Thách đấu + untimed
 * practice; g5/g6 only 60 s; "quay" is the lucky wheel.
 */
import type { Word } from "@/types/lesson";
import { GT_LESSONS } from "@/data/gt-data";
import { GT_CLASS } from "@/game/world/geometry";
import { gtUnlockedOf } from "@/features/gm/state/cards";

export type ArcId = "g1" | "g2" | "g3" | "g4" | "g5" | "g6";

export interface ArcMeta {
  name: string;
  zh: string;
  /** big symbol in the lobby */
  mark: string;
  rule: string;
  /** has Thách đấu + Luyện không tính giờ */
  full: boolean;
}

export const ARC: Record<ArcId, ArcMeta> = {
  g1: { name: "Nối từ", zh: "连连看", mark: "连", full: true, rule: "Chạm một chữ Hán rồi chạm nghĩa của nó. Xong cả bảng được thưởng thêm." },
  g2: { name: "Ghép chữ", zh: "拼汉字", mark: "拼", full: true, rule: "Chọn 2 bộ phận ghép thành chữ có nghĩa ở trên, trước khi hết giờ câu." },
  g3: { name: "Xếp câu", zh: "排句子", mark: "排", full: true, rule: "Chạm các từ theo đúng thứ tự câu tiếng Trung." },
  g4: { name: "Nghe thanh điệu", zh: "听声调", mark: "听", full: true, rule: "Nghe rồi chọn đúng thanh của âm, trước khi hết giờ câu." },
  g5: { name: "Bóng bay chữ", zh: "球", mark: "球", full: false, rule: "Bấm quả bóng mang chữ cần tìm trước khi nó bay mất." },
  g6: { name: "Đập chữ", zh: "打", mark: "打", full: false, rule: "Đập đúng chữ cần tìm khi nó ló lên khỏi lỗ." },
};

export const isArc = (z: string): z is ArcId => z in ARC;

/** Classes that have lessons with content (class picker shows only if ≥ 2). */
export function arcClasses(): number[] {
  return [1, 2, 3].filter((c) => Object.keys(GT_LESSONS).some((n) => +n >= GT_CLASS[c].from && +n <= GT_CLASS[c].to));
}

/** Word pool of a class: the first max(12, words opened) words (spec §13.1). */
export function arcPool(cl: number): Word[] {
  const C = GT_CLASS[cl] || GT_CLASS[1];
  const all: Word[] = [];
  let opened = 0;
  for (let n = C.from; n <= C.to; n++) {
    const L = GT_LESSONS[n];
    if (!L) continue;
    L.words.forEach((w) => {
      if (all.some((x) => x[0] === w[0])) return;
      all.push(w);
      if (gtUnlockedOf(n)) opened++;
    });
  }
  return all.slice(0, Math.max(12, opened));
}
