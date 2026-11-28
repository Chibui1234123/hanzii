/** One game at a table (spec §11.1–11.2): start (bots fill to 2 opponents), answers, end ranking and campus points +3/+5/+8. */
import { isLaunch } from "@/lib/price";
import { me, keys, setTarget } from "@/game/engine/state";
import { usePlayer } from "@/stores/player";
import { useUi } from "@/stores/ui";
import { sfx } from "@/services/sfx";
import { lvOf } from "@/game/entities/avatar-svg";
import { callHook } from "@/services/hooks";
import { CDG, CDQ_LEAD, CDQ_BOTS, cdqGet, cdqSet, cdqRand, cdqBuild, cdqActiveAt, cdqHumans, cdqPlayers, cdqSend, type CdqPlayerRow } from "../cdq-core";
import { gpNameOf } from "../community";
import { gtConfetti } from "../bits";
import { CdqGame } from "./Game";

/* ---------- ván chơi ---------- */
export let cdqLastPlay = { i: 0, g: "do", gm: "" };

export function cdPlay(i: number, fresh: boolean, g: string, gm: string): void {
  g = CDG[g] ? g : "do";
  const act = fresh ? null : cdqActiveAt(i);
  if (act) {
    g = CDG[act.g] ? act.g : "do";
    gm = act.gm || "";
  }
  const G = CDG[g],
    seed = act ? act.sd : Math.floor(Math.random() * 1e9),
    t0 = act ? act.t0 : Date.now() + CDQ_LEAD;
  cdqLastPlay = { i, g, gm: gm || "" };
  cdqSet({ i, seed, t0, g, gm: gm || "", N: G.N, T: G.T, Q: cdqBuild(seed, g), cur: -2, score: 0, k1: 0, la: -1, mine: {}, bots: [], miss: 0 });
  cdqFinished = false;
  const cdq = cdqGet()!;
  const hum = cdqHumans().length;
  if (hum < 2) {
    const R = cdqRand(seed ^ 0x5bd1),
      bs = CDQ_BOTS.slice()
        .sort(() => R() - 0.5)
        .slice(0, 2 - hum);
    cdq.bots = bs.map((b) => ({
      ...b,
      score: 0,
      ans: cdq.Q.map(() => (g === "ghep" ? { at: 15000 + R() * 24000, ok: R() < b.sk } : { at: 1600 + R() * 5600, ok: R() < b.sk })),
    }));
  }
  cdqSend();
  keys.clear();
  setTarget(null);
  useUi.getState().openRoom({
    mark: "社",
    title: `${G.name} – ` + (cdq.gm ? `Nhóm ${gpNameOf(cdq.gm)}` : `Bàn ${i + 1}`),
    sub: G.sub,
    variant: "duo",
    body: <CdqGame />,
  });
}

export function cdqAnswer(k: number, ok: boolean, bonus: number): void {
  const cdq = cdqGet();
  if (!cdq) return;
  if (cdq.mine[k] !== undefined) return; // already answered this question — don't double-score/overwrite
  cdq.mine[k] = ok ? 1 : 0;
  cdq.k1 = k + 1;
  cdq.la = ok ? 1 : 0;
  if (ok) cdq.score += bonus;
  try {
    sfx(ok ? "ok" : "bad");
  } catch {
    /* noop */
  }
  cdqSend();
}

/* ---------- nhịp ván: cdqLoop/cdqEnd làm việc trên trạng thái module ---------- */
export interface CdqUi {
  tick(): void;
  end(rows: CdqPlayerRow[]): void;
}
export let cdqUi: CdqUi | null = null,
  cdqFinished = false;

export const cdqRows = () => cdqPlayers(lvOf, me.h || 0, me.n, usePlayer.getState().points);

/** cdq.js `cdqEnd` — bảng xếp hạng + thưởng điểm (idempotent mỗi ván). */
export function cdqFinish(): void {
  const cdq = cdqGet();
  if (!cdq || cdqFinished) return;
  cdqFinished = true;
  const rows = cdqRows()
    .slice()
    .sort((a, b) => b.score - a.score);
  cdqUi?.end(rows);
  const rank = rows.findIndex((p) => p.me) + 1,
    pts = 3 + (rank === 1 ? 5 : rank === 2 ? 2 : 0);
  usePlayer.getState().award(`cdq:${cdq.seed}`, pts, rank === 1 ? "thắng ở Nhà sinh hoạt" : "chơi ở Nhà sinh hoạt");
  if (rank === 1) {
    try {
      // spec §17.3: before 1/12 the win card must not mention the discount code
      const msg = isLaunch()
        ? "Bạn vừa thắng ở Nhà sinh hoạt! Nhắn NowHanzi để được giáo viên tư vấn lộ trình 1-1 miễn phí nhé."
        : "Bạn vừa thắng ở Nhà sinh hoạt! Nhắn NowHanzi nhận mã giảm 20.000đ Thẻ học viên vĩnh viễn nhé.";
      callHook("fbNudge", "thang-ban-choi", msg);
    } catch {
      /* noop */
    }
    try {
      sfx("win");
      gtConfetti();
    } catch {
      /* noop */
    }
  }
}

/** cdq.js `cdqLoop` — một nhịp 150ms kiểm tra tiến độ ván. */
export function cdqLoop(): void {
  const cdq = cdqGet();
  if (!cdq) {
    cdqUi?.tick(); // paint the session-lost fallback instead of a frozen frame
    return;
  }
  const now = Date.now(),
    k = Math.floor((now - cdq.t0) / cdq.T);
  if (now < cdq.t0) {
    if (cdq.cur !== -1) cdq.cur = -1;
    cdqUi?.tick();
    return;
  }
  if (k >= cdq.N || (cdq.cur === cdq.N - 1 && cdqRows().every((p) => p.done))) return cdqFinish();
  if (k !== cdq.cur) cdq.cur = k;
  cdqUi?.tick();
}

/** The game screen binds its repaint/end callbacks here (null on unmount). */
export const bindCdqUi = (ui: CdqUi | null) => {
  cdqUi = ui;
};
export const getCdqUi = () => cdqUi;
/** Last game started (for "Chơi lại" after a lost session). */
export const lastPlay = () => cdqLastPlay;
