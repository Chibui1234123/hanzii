/**
 * End of a Thử thách session (spec §7.4, §14.2):
 * - 10 + 5 if no mistakes + 3 if the best streak ≥ 5 (once per session per day)
 * - first completion of the session +5 (inside gtCheckDone)
 * - listened to all new words of the session +10 (once; teach cards read them)
 * The end screen shows the total actually earned in this run.
 */
import { gtLabel } from "@/data/gt-data";
import { gtState, gtSave } from "@/stores/gt";
import { usePlayer } from "@/stores/player";
import { callHook } from "@/services/hooks";
import { sfx } from "@/services/sfx";
import { dstr } from "@/lib/helpers";
import { ls } from "@/lib/storage";
import { gtBSteps, gtSeen, gtCheckDone, gtStarCheck, gtNS, gtUnlocked, setGt } from "@/features/gt/scene/core";
import { setDuoSession } from "../engine";
import type { EndInfo } from "./end";
import type { DuoState } from "./types";

export function finishSession(s: DuoState): EndInfo {
  const sec = Math.round((Date.now() - s.t0) / 1000);
  const acc = Math.round((100 * (s.total - s.wrong)) / Math.max(1, s.total));
  const perfect = s.wrong === 0;
  if (s.review) {
    const info = { t0: s.t0, sec, total: s.total, wrong: s.wrong, review: s.review, rvTitle: s.rvTitle };
    setDuoSession(info);
    callHook("libEnd", info);
    return { xp: 0, acc, sec, perfect, nb: 0, nextN: 0 };
  }
  const { n, b } = s;
  const before = usePlayer.getState().points;
  setDuoSession({ t0: s.t0, sec, total: s.total, wrong: s.wrong, rvTitle: s.rvTitle });
  setGt({ buoi: b, buoiFor: n });
  gtBSteps(n, b).forEach((k) => gtSeen(n, k));
  gtCheckDone(n);
  callHook("chMark", n, b);
  if (s.listenOk >= 3) {
    const st = gtState();
    st.listen = st.listen || {};
    if (!st.listen[n]) {
      st.listen[n] = 1;
      gtSave(st);
    }
  }
  const award = usePlayer.getState().award;
  const base = 10 + (perfect ? 5 : 0) + (s.best >= 5 ? 3 : 0);
  award(`duo:${n}:${b}:${dstr()}`, base, `xong Buổi ${b} – ${gtLabel(n)}`);
  // teach cards read every new word of the session → "nghe đủ từ mới" (same key as Giáo trình)
  award(`gt:words:${n}:${b}`, 10, "nghe đủ từ mới");
  gtStarCheck(n);
  ls.set("nh:q:gt", dstr()); // "Học bài Giao tiếp" done today (spec §15.2)
  callHook("nvPaint");
  const nb = b < gtNS(n) ? b + 1 : 0;
  const nextN = !nb && gtUnlocked(n + 1) ? n + 1 : 0;
  callHook("fbNudge", "buoi-dau", "Bạn vừa xong buổi học đầu tiên! Nhắn NowHanzi để được giáo viên tư vấn lộ trình 1-1 miễn phí.");
  if (perfect || !nb) callHook("gtConfetti");
  sfx("win");
  const xp = Math.max(0, usePlayer.getState().points - before);
  return { xp, acc, sec, perfect, nb, nextN };
}
