/** Duel progress and result: more correct wins, tie → faster wins, +8 per opponent/game/day. */
import { GAMES } from "@/data/games-data";
import { dstr } from "@/lib/helpers";
import { usePlayer } from "@/stores/player";
import { callHook } from "@/services/hooks";
import { sendPresence } from "@/services/presence/runtime";
import { sfx } from "@/services/sfx";
import { bumpTd, useTd, type TdResultData, type TdState } from "./state";
import { tds } from "./session";
import { tdBetter, tdEncode, tdSec } from "./util";
import { tdOpp, tdOppStat, tdSend } from "./wire";

export function tdProg(k: number, ok: number): void {
  if (!tds.g || !tds.td) return;
  tds.td.k = k;
  tds.td.ok = ok;
  tdSend();
  bumpTd();
}

/** td.js `tdMyDone` — my game finished (via tds.g.onDone). */
export function tdMyDone(S: TdState, r: { ok: number; total: number; ms: number }): void {
  if (tds.td !== S) return;
  S.dn = 1;
  S.ok = r.ok;
  S.tot = r.total || S.tot;
  S.ms = r.ms;
  S.k = S.tot;
  tdSend(true);
  bumpTd();
  setTimeout(() => {
    if (tds.td === S) tdMaybeResult();
  }, 700);
}

/** td.js `tdMaybeResult`. */
export function tdMaybeResult(): void {
  const S = tds.td;
  if (!S || !S.dn || S.shown) return;
  if (S.role === "async")
    return tdResult(S, S.target ? { n: "Người thách đấu", ok: S.target.ok, tot: S.target.tot, ms: S.target.ms } : null);
  const o = tdOpp();
  const ot = tdOppStat(o);
  if (ot) S.oppLast = { ...ot };
  // opponent finished (now, or before leaving the room) → the real result
  const fin = ot && ot.dn ? ot : !o && S.oppLast?.dn ? S.oppLast : null;
  if (fin) return tdResult(S, { n: S.oppName || "Bạn đấu", ok: fin.ok, tot: fin.tot || S.tot || 0, ms: fin.ms });
  if (!o && S.oppSeen && Date.now() - S.oppSeen > 8000) return tdResult(S, null, true);
  if (useTd.getState().playSub !== "wait") useTd.getState().setPlay("wait");
}

/** td.js `tdResult` — score table, award, challenge code, replay buttons. */
export function tdResult(S: TdState, opp: { n: string; ok: number; tot: number; ms: number } | null, left?: boolean): void {
  S.shown = 1;
  const G = GAMES[S.id];
  const mine = { ok: S.ok || 0, ms: S.ms || 0 };
  let head: string,
    win = false;
  if (left) {
    head = "Bạn đấu đã rời phòng, bạn thắng!";
    win = true;
  } else if (!opp) head = "Xong! Đây là mã thách đấu của bạn";
  else if (opp.ok === mine.ok && tdSec(opp.ms) === tdSec(mine.ms)) head = "Hoà! Ngang tài ngang sức";
  else {
    win = tdBetter(mine, opp);
    head = win ? "Bạn thắng!" : `${opp.n} thắng rồi, đấu lại nhé!`;
  }
  const res: TdResultData = {
    head,
    win,
    rows: [
      { n: "Bạn", ok: mine.ok, tot: S.tot || 0, ms: mine.ms, me: true },
      ...(opp ? [{ n: opp.n, ok: opp.ok, tot: opp.tot, ms: opp.ms, me: false }] : []),
    ],
  };
  if (S.role === "async" || S.role === "bot") {
    res.code = tdEncode(S.id, S.lv, S.seed, mine.ok, S.tot || 0, mine.ms);
    res.codeLabel = opp ? "Gửi bộ câu này kèm điểm của bạn" : "Mã thách đấu";
    res.codeText = `Mình đạt ${mine.ok}/${S.tot} câu đúng trong ${tdSec(mine.ms)} giây ở ${G.name} (khuôn viên NowHanzi). Vào gian ${G.name}, bấm Thách đấu rồi nhập mã ${res.code} để vượt điểm mình nhé!`;
  }
  useTd.getState().setPlay("result", res);
  if (win) {
    try {
      usePlayer.getState().award(`td:win:${S.id}:${dstr()}:${S.oppNw || (opp && opp.n) || "x"}`, 8, "thắng thách đấu"); // once per opponent, game, day
      sfx("win");
      callHook("gtConfetti");
    } catch {
      /* noop */
    }
  }
  if (S.role !== "async" && S.role !== "bot") {
    setTimeout(() => {
      if (tds.td === S) {
        if (tds.tick) {
          clearInterval(tds.tick);
          tds.tick = null;
        }
        S.gone = 1;
        sendPresence({ td: { st: "x" } });
      }
    }, 4000);
  }
}
