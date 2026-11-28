/**
 * End of a mission (spec §7.5): mark the session seen, listen star, points
 * (+15 first time, else +5 replay once a day), friendship heart (max 5),
 * gift for finishing a lesson's missions, invite card.
 */
import { dstr } from "@/lib/helpers";
import { ls } from "@/lib/storage";
import { sfx } from "@/services/sfx";
import { callHook } from "@/services/hooks";
import { usePlayer } from "@/stores/player";
import { gtSave, gtState, useGt } from "@/stores/gt";
import { gtBSteps, gtCheckDone, gtSeen, gtStarCheck, msDone, msFr, msGiftName, msLastSet } from "../core";
import type { MsMission } from "../data";

export interface MissionRun {
  miss: number;
  t0: number;
  listenN: number;
  listenOk: number;
}

export interface MissionEnd {
  first: boolean;
  sec: number;
  fr: number;
  gift: string;
}

export function missionRewards(M: MsMission, id: string, run: MissionRun): MissionEnd {
  const { n, b } = M;
  const sec = Math.round((Date.now() - run.t0) / 1000);
  const first = !msDone()[id];
  useGt.getState().setSession({ buoi: b, buoiFor: n });
  gtBSteps(n, b).forEach((k) => gtSeen(n, k));
  gtCheckDone(n);
  if ((run.listenOk || run.listenN >= 2) && run.miss <= 3) {
    const S = { ...gtState(), listen: { ...(gtState().listen || {}) } };
    if (!S.listen[n]) {
      S.listen[n] = 1;
      gtSave(S);
    }
  }
  const award = usePlayer.getState().award;
  // +15 the first time; a replay gives +5 once a day (never both)
  if (!award(`ms:${id}`, 15, `nhiệm vụ “${M.title}”`)) award(`ms:${id}:${dstr()}`, 5, "chơi lại nhiệm vụ");
  gtStarCheck(n);
  ls.set("nh:q:gt", dstr()); // "Học bài Giao tiếp" done today (spec §15.2)
  callHook("nvPaint");
  const G = msDone();
  G[id] = (G[id] || 0) + 1;
  ls.set("nh:ms", JSON.stringify(G));
  const FR = msFr();
  FR[M.npcKey] = Math.min(5, ((FR[M.npcKey] as number) || 0) + 1);
  FR._n = FR._n || {};
  FR._n[M.npcKey] = [M.npc.name, M.npc.zh, M.npc.h, M.npc.lv];
  ls.set("nh:fr", JSON.stringify(FR));
  msLastSet(id);
  sfx("win");
  callHook("gtConfetti");
  callHook("fbNudge", "buoi-dau", "Bạn vừa xong nhiệm vụ đầu tiên! Nhắn NowHanzi để được giáo viên tư vấn lộ trình 1-1 miễn phí.");
  return { first, sec, fr: FR[M.npcKey] as number, gift: msGiftName(n, G) };
}
