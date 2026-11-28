/** Lecture hall: each room is a Giao tiếp class; opening a class and its board buttons (spec §7.1). */
import { ls } from "@/lib/storage";
import { GT_CLASS, FLR } from "@/game/world/geometry";
import { me } from "@/game/engine/state";
import { useGt, gtState } from "@/stores/gt";
import { callHook } from "@/services/hooks";
import { gtUnlockedOf } from "./cards";
import { GT_NEED } from "./shop";
import { gtFreeLesson } from "@/lib/gt-unlock";

/* ===== Giảng đường: mỗi phòng là một lớp Giao tiếp cấp tốc ===== */
export let gtOnly = 0;
export const getGtOnly = (): number => gtOnly;
export const setGtOnly = (v: number): void => {
  gtOnly = v;
};

export function gtClassLesson(lv: number): number {
  const c = GT_CLASS[lv];
  if (!c) return 0;
  const s = gtState();
  let first = 0;
  let last = 0;
  for (let i = c.from; i <= c.to; i++) {
    if (gtUnlockedOf(i)) {
      if (!first) first = i;
      last = i;
      if (!s.done[i] || ((callHook<number>("gtStars", i) ?? 0) < GT_NEED && !gtFreeLesson(i + 1))) return i;
    }
  }
  return last || first;
}

/** window flags shared with the GT feature (gt/scene declares the globals). */
export const win = (): { _gtMap?: number; _gtNext?: string[] | null } =>
  window as { _gtMap?: number; _gtNext?: string[] | null };

export function openGTClass(lv: number): void {
  ls.set("nh:tab", "gt");
  // task 2 of "Mục tiêu hôm nay" is done only after finishing a session (spec §15.2), not here
  gtOnly = lv;
  const n = gtClassLesson(lv);
  const C = GT_CLASS[lv];
  const gt = useGt.getState();
  if (gt.cur && (gt.cur < C.from || gt.cur > C.to)) gt.setSession({ cur: 0 });
  if (win()._gtMap) {
    win()._gtMap = 0;
    useGt.getState().setSession({ cur: 0 });
  } else if (win()._gtNext && n) {
    const L = win()._gtNext!;
    const buoi = callHook<number>("gtCurB", n) ?? 1;
    const st = callHook<string[]>("gtBSteps", n, buoi) ?? [];
    const cand = L.filter((k) => st.includes(k));
    const step = cand.find((k) => !callHook<boolean>("gtIsSeen", n, buoi, k)) || cand[0] || st[0];
    useGt.getState().setSession({ cur: n, buoi, buoiFor: n, step });
    win()._gtNext = null;
  } else if (n && !useGt.getState().cur) {
    useGt.getState().setSession({ cur: n, step: "goal" });
  }
  // openLessonList (not "openLesson"): openLesson routes back through
  // openGTClass on the GT floor → infinite recursion. The lesson-list
  // dialog renders the GT roadmap, or GtLesson when gt.cur is set above.
  callHook("openLessonList");
  callHook("nvPaint");
}

/* ===== nút trên bảng lớp (gm.js `cbLesson`/`cbMap` wiring) ===== */
export function cbLesson(): void {
  const n = me && me.sc === 1 && FLR.lop === "gt" ? gtClassLesson(me.cl || 1) : 0;
  if (n) callHook("duoStart", n);
  else callHook("openLesson");
}
export function cbMap(): void {
  win()._gtMap = 1;
  callHook("openLesson");
}
