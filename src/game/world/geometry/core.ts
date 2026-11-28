/** Map size, speed, classes and floors (spec §3, §7.1, §22). */
import { ls } from "@/lib/storage";
import { GT_LESSONS } from "@/data/gt-data";

export const W = 1900;
export const H = 1000;
export const R = 13;
export const SPEED = 210;

export interface GtClassInfo {
  name: string;
  short: string;
  from: number;
  to: number;
  book: string;
}

export const GT_CLASS: Record<number, GtClassInfo> = {
  1: { name: "Nhập môn 1", short: "入门 1", from: 1, to: 15, book: "入门篇（上）" },
  2: { name: "Nhập môn 2", short: "入门 2", from: 16, to: 30, book: "入门篇（下）" },
  3: { name: "Cơ sở", short: "基础", from: 31, to: 55, book: "基础篇（上）+（下）" },
};

export function gtClassName(lv: number): string {
  return (GT_CLASS[lv] || GT_CLASS[1]).name;
}

/** tạm thời chỉ mở tầng Giao tiếp; đổi thành false để mở lại tầng HSK */
export const GT_ONLY = true;

export type FloorId = "hsk" | "gt";

/** Per-building floor selection (mutable; persisted per building). */
export const FLR: { lop: FloorId; thu: FloorId } = {
  lop: GT_ONLY || ls.get("nh:fl:lop") === "gt" ? "gt" : "hsk",
  thu: GT_ONLY || ls.get("nh:fl:thu") === "gt" ? "gt" : "hsk",
};

export function LVN(lv: number): string {
  return GT_ONLY ? gtClassName(lv) : "HSK " + lv;
}

export function LVS(): number[] {
  return GT_ONLY
    ? [1, 2, 3].filter((l) =>
        Object.keys(GT_LESSONS).some(
          (k) => Number(k) >= GT_CLASS[l].from && Number(k) <= GT_CLASS[l].to,
        ),
      )
    : [1, 2, 3];
}

export function clsName(lv: number, fl?: FloorId): string {
  return (fl || FLR.lop) === "gt" ? gtClassName(lv) : "HSK " + lv;
}
