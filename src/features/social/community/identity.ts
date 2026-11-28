/** Learner identity tokens (spec §18.2 `u`, `nw`). */
import { ls } from "@/lib/storage";
import { dstr, daysBetween } from "@/lib/helpers";
import { hasRoom } from "@/services/presence/runtime";

/** Shared-table user id = the signed-in account id (set at login). */
export const cuidNow = (): string => ls.get("nh:uid") || "";

/** "Bạn mới" token, sent only on the learner's first day. */
export const myTok: string = (() => {
  let t = ls.get("nh:tok");
  if (!t) {
    t = Math.random().toString(36).slice(2, 10);
    ls.set("nh:tok", t);
  }
  return t;
})();

export const hasComm = () => hasRoom() && !!cuidNow();

/** Day number since the first visit (1 = first day). */
export function nvDay(): number {
  let f = ls.get("nh:first");
  if (!f) {
    f = dstr();
    ls.set("nh:first", f);
  }
  return daysBetween(f, dstr()) + 1;
}

export const newbieTok = () => (nvDay() === 1 ? myTok : "");
