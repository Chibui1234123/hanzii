/** Coins, day streak, chest, level-up and HUD repaint (spec §14.3–14.4, §15.1). */
import { dstr, daysBetween } from "@/lib/helpers";
import { me } from "@/game/engine/state";
import { toast } from "@/stores/ui";
import { useGm, gmSave, GM_SLOTS, GM_FREEZE_MAX } from "@/stores/gm";
import { callHook } from "@/services/hooks";
import { GM_SHOP, gmTitle } from "./shop";

/* ===== store-backed accessors (gmGet/gmXu/gmDiff/gmStreak/gmToday/gmAc) ===== */
export const gmXu = (): number => useGm.getState().xu();
export const gmDiff = (a: string, b: string): number => (a && b ? daysBetween(a, b) : 999);
export const gmStreak = (): number => useGm.getState().streak();
export const gmToday = (): boolean => useGm.getState().today();
export const gmAc = (): string => useGm.getState().ac();

/* ===== chuỗi ngày & rương thưởng ===== */
export function gmGoalHit(): void {
  const cur = useGm.getState().g;
  const g = { ...cur, hist: [...cur.hist], own: [...cur.own], chests: [...cur.chests], titles: cur.titles ? [...cur.titles] : cur.titles };
  const t = dstr();
  if (g.last === t) return;
  const d = gmDiff(g.last, t);
  let used = false;
  if (d === 1) g.cnt++;
  else if (d === 2 && g.frz > 0) {
    g.frz--;
    g.cnt++;
    used = true;
  } else g.cnt = 1;
  g.last = t;
  g.best = Math.max(g.best, g.cnt);
  g.hist = [...new Set([...g.hist, t])].slice(-60);
  let chest = 0;
  if (g.cnt % 7 === 0 && !g.chests.includes(g.cnt)) {
    g.chests.push(g.cnt);
    chest = g.cnt;
    g.bonus += 50;
    if (g.frz < GM_FREEZE_MAX) g.frz++;
  }
  gmSave(g);
  me.ac = gmAc();
  toast(`🔥 Chuỗi ${g.cnt} ngày! Xong mục tiêu hôm nay` + (used ? " (đã dùng 1 thẻ đóng băng)" : ""));
  if (chest) setTimeout(() => callHook("gmChest", chest), 1200);
}

/* ===== cấp độ ===== */
export function gmLevelUp(lv: number, rewards: string[]): void {
  callHook("gtConfetti");
  toast(`⭐ Lên cấp ${lv} – ${gmTitle(lv)}` + (rewards && rewards.length ? " – Mở khoá: " + rewards.join(", ") : ""));
  const nxt = GM_SLOTS.flatMap((k) => GM_SHOP[k].items.filter((it) => it[3] === lv).map((it) => it[1]));
  if (nxt.length) setTimeout(() => toast("Cửa hàng mở thêm: " + nxt.join(", ")), 2600);
}

/* ===== gmPaint: HUD refresh fan-out (store emits `gmPaint` on save) ===== */
export const paintFns = new Set<() => void>();
export function onGmPaint(fn: () => void): () => void {
  paintFns.add(fn);
  return () => paintFns.delete(fn);
}
export function gmPaint(): void {
  paintFns.forEach((f) => {
    try {
      f();
    } catch {
      /* isolate */
    }
  });
}
