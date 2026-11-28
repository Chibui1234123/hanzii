/** Duel flow: panel, host/join a room, waiting, countdown, start the game. */
import { createElement, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { GAMES } from "@/data/games-data";
import { getCurLevel } from "@/lib/curriculum";
import { keys, me, setTarget } from "@/game/engine/state";
import { useUi, toast } from "@/stores/ui";
import { bumpTd, useTd, type TdPeer, type TdState, type TdWire } from "./state";
import { TdCountdown, TdJoined, TdPanel, TdPlay, TdWait } from "./views";
import { tds } from "./session";
import { tdBotRun } from "./bot";
import { tdMaybeResult, tdMyDone } from "./result";
import { tdNewSeed, tdRoomCode, tdSeeded } from "./util";
import { tdPeers } from "./wire";
import { tdLeave, tdOpp, tdOppStat, tdSend } from "./wire";

/* ================= khung chung ================= */

/** td.js `tdShell` — swap the shared room dialog to a duel screen. */
export function tdShell(title: string, sub: string, body: ReactNode): void {
  keys.clear();
  setTarget(null);
  useUi.getState().openRoom({ mark: "战", title, sub: sub || "", body, variant: "default" });
}

/** td.js `tdPanel` — the "Thách đấu" two-card panel. */
export function tdPanel(id: string, lv0?: number): void {
  tdLeave();
  const G = GAMES[id];
  if (!G) return;
  const lv = G.lv ? lv0 || me.cl || getCurLevel() || 1 : 1;
  tdShell(
    `Thách đấu: ${G.name}`,
    "Đấu trực tiếp với bạn, hoặc gửi mã để bạn vượt điểm",
    createElement(TdPanel, { id, lv0: lv }),
  );
}

/** td.js `tdHost` — create a room (optionally inviting one online player). */
export function tdHost(id: string, lv: number, o: { inv?: string; name?: string }): void {
  tdLeave();
  tds.td = { id, lv, seed: tdNewSeed(), code: tdRoomCode(), role: "host", st: "w", inv: o.inv || "", oppName: o.name || "" };
  tdSend(true);
  tdWait();
  tds.tick = setInterval(tdTick, 400);
}

/** td.js `tdJoin` — join a host's room by 4-char code. */
export function tdJoin(code: string): boolean {
  let h: TdPeer | null = null;
  for (const p of tdPeers()) {
    if (p.td && p.td.r === code && p.td.st === "w") h = p;
  }
  if (!h) return false;
  tdLeave();
  tds.td = { id: h.td!.g, lv: h.td!.lv, seed: h.td!.sd, code, role: "guest", st: "r", oppNw: h.uid || h.nw, oppName: h.n };
  tdSend(true);
  const G = GAMES[tds.td.id];
  tdShell(`Thách đấu: ${G.name}`, `Phòng ${code}`, createElement(TdJoined, { host: h.n }));
  tds.tick = setInterval(tdTick, 400);
  return true;
}

/** td.js `tdWait` — host waiting room. */
export function tdWait(): void {
  const S = tds.td;
  if (!S) return;
  const G = GAMES[S.id];
  tdShell(`Thách đấu: ${G.name}`, S.oppName ? `Đang mời ${S.oppName}` : "Gửi mã phòng cho bạn", createElement(TdWait));
}

/** td.js `tdTick` — 400ms room heartbeat. */
export function tdTick(): void {
  if (!tds.td) {
    if (tds.tick) {
      clearInterval(tds.tick);
      tds.tick = null;
    }
    return;
  }
  if (!useUi.getState().room.open) {
    tdLeave();
    return;
  }
  const S = tds.td;
  const o = tdOpp();
  const ot = tdOppStat(o) as TdWire | null;

  if (S.role === "host" && S.st === "w" && ot && ot.st === "r") {
    S.oppNw = (o as TdPeer).uid || (o as TdPeer).nw;
    S.oppName = (o as TdPeer).n;
    S.st = "go";
    S.t0 = Date.now() + 4200;
    tdSend(true);
    tdCountdown();
    return;
  }
  if (S.role === "guest" && S.st === "r") {
    if (!o) {
      if (!S.lost) S.lost = Date.now();
      else if (Date.now() - S.lost > 8000) {
        const id = S.id,
          lv = S.lv;
        tdPanel(id, lv);
        toast("Phòng đã đóng.");
      }
      return;
    }
    S.lost = 0;
    if (ot && ot.st === "go" && ot.t0) {
      let t0 = ot.t0;
      if (t0 - Date.now() > 6000 || t0 - Date.now() < -1500) t0 = Date.now() + 1500;
      S.t0 = t0;
      S.st = "go";
      tdSend(true);
      tdCountdown();
    }
    return;
  }
  if (S.st === "go") {
    if (o) {
      S.oppSeen = Date.now();
      const n = (o as TdPeer).n;
      if (n) S.oppName = n;
    }
    bumpTd();
    if (S.dn) tdMaybeResult();
  }
}

/** td.js `tdCountdown` — "3…2…1" then tdStart. */
export function tdCountdown(): void {
  const S = tds.td;
  if (!S) return;
  const G = GAMES[S.id];
  tdShell(
    `Thách đấu: ${G.name}`,
    S.oppName ? `Bạn đấu với ${S.oppName}` : "Thử thách vượt điểm",
    createElement(TdCountdown, { S, onStart: tdStart }),
  );
}

/**
 * td.js `tdStart` — mount the shared game under the seeded RNG.
 * The original ran `tdSeeded(seed, () => gameX(pane,…))` synchronously, so only
 * the initial pool/shuffle calls are deterministic; React mounts the game inside
 * a `flushSync`ed room-body update so the same holds for mount-time shuffles,
 * while later per-question shuffles use real randomness (same as the original).
 */
export function tdStart(S: TdState): void {
  if (tds.td !== S) return;
  const G = GAMES[S.id];
  S.k = 0;
  S.ok = 0;
  S.tot = ({ g1: 6, g2: 5, g3: 5, g4: 6 } as Record<string, number>)[S.id] || 6;
  tds.g = { id: S.id, t0: performance.now(), onDone: (r) => tdMyDone(S, r) };
  useTd.getState().setPlay("game");
  bumpTd();
  const sub = S.oppName ? `Bạn đấu với ${S.oppName}` : S.target ? "Vượt điểm người thách đấu" : "Chơi lấy mã thách đấu";
  tdSeeded(S.seed, () => {
    flushSync(() => {
      tdShell(`Thách đấu: ${G.name}`, sub, createElement(TdPlay));
    });
  });
  if (S.role === "bot") tdBotRun(S);
}

/** td.js `tdProg` — progress ping from the running game. */
