/** Duel against a bot and playing from a code. */
import { TD_BOTS, bumpTd, type TdState, type TdTarget } from "./state";
import { tds } from "./session";
import { tdCountdown, tdTick } from "./lobby";
import { tdMaybeResult } from "./result";
import { tdNewSeed } from "./util";
import { tdLeave } from "./wire";

/* ================= bot ================= */

/** td.js `tdBot`. */
export function tdBot(id: string, lv: number): void {
  tdLeave();
  tds.td = {
    id,
    lv,
    seed: tdNewSeed(),
    role: "bot",
    st: "go",
    t0: Date.now() + 4000,
    oppName: "Bot " + TD_BOTS[Math.floor(Math.random() * TD_BOTS.length)],
  };
  tds.td.opp = { k: 0, ok: 0, dn: 0, ms: 0 };
  tdCountdown();
  tds.tick = setInterval(tdTick, 400);
}

/** td.js `tdBotRun` — bot progresses with ~62–87% accuracy on a fixed pace. */
export function tdBotRun(S: TdState): void {
  const tot = S.tot || 6,
    t0 = performance.now(),
    acc = 0.62 + Math.random() * 0.25,
    pace = S.id === "g1" ? [1800, 3600] : [3200, 6200];
  const step = () => {
    if (tds.td !== S) return;
    const o = S.opp!;
    o.k++;
    if (Math.random() < acc) o.ok++;
    if (o.k >= tot) {
      o.dn = 1;
      o.ms = performance.now() - t0;
      if (S.id === "g1") o.ok = Math.max(o.ok, tot - 2);
    }
    bumpTd();
    if (S.dn) tdMaybeResult();
    if (!o.dn) tds.bot = setTimeout(step, pace[0] + Math.random() * (pace[1] - pace[0]));
  };
  tds.bot = setTimeout(step, pace[0] + Math.random() * (pace[1] - pace[0]));
}

/* ================= chơi theo mã ================= */

/** td.js `tdAsync` — solo run for a code, or beating someone's code. */
export function tdAsync(id: string, lv: number, seed: number, target: TdTarget | null): void {
  tdLeave();
  tds.td = { id, lv, seed, role: "async", st: "go", t0: Date.now() + 4000, target, oppName: "" };
  tdCountdown();
  tds.tick = setInterval(tdTick, 400);
}
