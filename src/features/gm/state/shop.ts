/** Lesson unlock constants, level titles and the coin shop (spec §7.6, §14.3, §15.5). */
import { GM_SLOTS, GM_FREEZE_MAX, GM_FREEZE_PRICE, type GmSlot } from "@/stores/gm";

/* gt-core.js curriculum constants (owned by the GT feature when ported). */
export { GT_FREE, GT_NEED } from "@/lib/gt-unlock";

/* ===== danh hiệu & cửa hàng ===== */
export const GM_TITLES: [number, string][] = [
  [1, "Tân binh"], [3, "Học trò"], [5, "Chăm chỉ"], [8, "Giỏi giang"],
  [10, "Tinh anh"], [13, "Cao thủ"], [16, "Bậc thầy"], [20, "Đại sư"],
];

export function gmTitle(lv: number): string {
  let t = GM_TITLES[0][1];
  GM_TITLES.forEach(([l, n]) => {
    if (lv >= l) t = n;
  });
  return t;
}

/** Shop item: [id, name, price, needLv, extra?] (extra = emoji màu khung). */
export type GmShopItem = [number, string, number, number, (string | undefined)?];

export const GM_SHOP: Record<GmSlot, { name: string; items: GmShopItem[] }> = {
  hat: { name: "Mũ", items: [[1, "Mũ lưỡi trai", 40, 1], [2, "Nón lá", 60, 1], [3, "Mũ tốt nghiệp", 120, 5], [4, "Vương miện", 250, 10], [5, "Mũ Trạng nguyên", 0, 1]] },
  glass: { name: "Kính", items: [[1, "Kính tròn", 30, 1], [2, "Kính râm", 50, 1]] },
  pet: { name: "Thú cưng", items: [[1, "Mèo con", 80, 1, "🐱"], [2, "Cún con", 80, 1, "🐶"], [3, "Gấu trúc", 150, 6, "🐼"], [4, "Rồng nhỏ", 300, 12, "🐉"]] },
  tag: { name: "Khung tên", items: [[1, "Khung vàng", 60, 1, "#C9952F"], [2, "Khung ngọc", 60, 1, "#0F766E"], [3, "Khung tím", 100, 8, "#6D28D9"], [4, "Khung son đỏ", 0, 1, "#B3261E"]] },
};

/** Card-only items (spec §15.5): free for card holders, "Mở bằng thẻ" for others. */
export const VIP_ITEMS = new Set(["hat:5", "tag:4"]);

export { GM_SLOTS, GM_FREEZE_MAX, GM_FREEZE_PRICE };
