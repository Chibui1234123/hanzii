/** Receive a peer's presence (spec §18.2): every value is checked and clamped (name ≤ 20, colour list, points ≤ 1.000.000, vip). */
import { usePresence } from "@/stores/presence";
import { COLORS } from "@/stores/player";
import { mkPlayer, type PlayerState } from "@/types/player";
import { W, H } from "@/game/world/geometry";
import { emitHook } from "@/services/hooks";
import { isFresh } from "./fresh";
import type { PeerInfo } from "./types";

/**
 * presence.js `absorb` — sanitize & merge a peer presence update. `into` is
 * `others` (drawn) or the hidden device list of an account (accounts.ts).
 */
export function absorb(p: PeerInfo, quiet?: boolean, into?: Map<string, PlayerState>): void {
  if (p.sameTab || p.kind === "bot") return;
  const pr = (p.presence || {}) as Record<string, unknown>;
  const others = into ?? usePresence.getState().others;
  const shown = others === usePresence.getState().others;
  if (typeof pr.x !== "number" || typeof pr.y !== "number") {
    others.delete(p.peer);
    return;
  }
  const n = String(pr.n || "").slice(0, 20) || "Học viên";
  const c = COLORS.includes(pr.c as string) ? (pr.c as string) : COLORS[0];
  const d = Math.max(0, Math.min(3, Math.round(Number(pr.d) || 0))) as 0 | 1 | 2 | 3;
  const scv = Number(pr.sc);
  const sc = ([1, 2, 3, 4, 5].includes(scv) ? scv : 0) as 0 | 1 | 2 | 3 | 4 | 5;
  const seat = sc === 1 ? Math.max(-1, Math.min(11, Math.round(Number(pr.seat)))) : -1;
  const h = [0, 1, 2, 3].includes(pr.h as number) ? (pr.h as number) : 0;
  const ac =
    typeof pr.ac === "string" && /^\d{1,2}(,\d{1,2}){3}$/.test(pr.ac) ? pr.ac : "0,0,0,0";
  const pv = Math.max(0, Math.min(1000000, Math.round(Number(pr.p) || 0)));
  const b = Math.max(0, Math.min(99, Math.round(Number(pr.b) || 0)));
  const cl = sc && [1, 2, 3].includes(pr.cl as number) ? (pr.cl as number) : 0;
  const fl = pr.fl === "gt" ? "gt" : "hsk";
  const x = Math.max(0, Math.min(W, pr.x));
  const y = Math.max(0, Math.min(H, pr.y));

  let o = others.get(p.peer);
  if (!o) {
    o = mkPlayer({ x, y, n, c, d, sc, seat: Number.isFinite(seat) ? seat : -1 });
    o.h = h;
    others.set(p.peer, o);
    if (!quiet && shown) emitHook("sys", `${n} vừa vào trung tâm`);
  } else {
    if (sc !== o.sc) {
      o.x = x;
      o.y = y;
    }
    o.tx = x;
    o.ty = y;
    o.d = d;
    o.m = pr.m ? 1 : 0;
    o.n = n;
    o.c = c;
    o.sc = sc;
    o.seat = Number.isFinite(seat) ? seat : -1;
    o.h = h;
  }
  o.b = String(b);
  o.cl = cl;
  o.fl = fl;
  o.ac = ac;
  o.p = pv;
  o.vip = pr.vip === true;
  (o as { ad?: boolean }).ad = pr.ad === true; // admin: left out of boards
  emitHook("commAbsorb", o, pr);

  // cdq quiz state
  const q = pr.qz as Record<string, unknown> | undefined;
  if (q && typeof q === "object") {
    const tb = (q.tb as number) | 0;
    (o as unknown as Record<string, unknown>).qz =
      tb >= 0 && tb < 6 && tb !== -1
        ? {
            tb,
            sd: +((q.sd as number) || 0),
            t0: +((q.t0 as number) || 0),
            sc: Math.max(0, Math.min(5000, +((q.sc as number) || 0))),
            k: Math.max(0, Math.min(9, (q.k as number) | 0)),
            la: q.la ? 1 : 0,
            g: ["do", "ghep", "thanh"].includes(q.g as string) ? q.g : "do",
            gm: typeof q.gm === "string" && /^[A-Z0-9]{0,8}$/.test(q.gm) ? q.gm : "",
          }
        : null;
  }

  // emote action
  const a = pr.a as { k?: string; t?: number } | undefined;
  if (isFresh(p.peer, "a", a?.t) && a && shown) emitHook("emote", o, String(a.k));
  // speech bubble
  const s = pr.s as { m?: string; t?: number } | undefined;
  if (isFresh(p.peer, "s", s?.t) && s && shown) {
    const mtxt = String(s.m || "").slice(0, 100);
    if (mtxt) {
      o.bubble = mtxt;
      o.bubbleUntil = performance.now() + 7000;
      emitHook("addMsg", n, mtxt);
    }
  }
}
