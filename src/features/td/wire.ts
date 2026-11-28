/** Duel presence: send my duel state, leave, read opponents and invites. */
import { GAMES } from "@/data/games-data";
import { usePresence } from "@/stores/presence";
import { sendPresence } from "@/services/presence/runtime";
import { sfx } from "@/services/sfx";
import type { PlayerState } from "@/types/player";
import { TD_G, useTd, type TdInvite, type TdOppStat, type TdPeer, type TdWire } from "./state";
import { tds } from "./session";
import { myTok } from "./util";
import { ls } from "@/lib/storage";
import { lockKind } from "@/features/nv/locks";
import { shadow } from "@/services/presence/accounts";

/** Visible players + hidden older devices of the same accounts (plan 21.8): a duel keeps working on either. */
export const tdPeers = (): TdPeer[] => [...usePresence.getState().others.values(), ...shadow.values()] as TdPeer[];

/* ================= gửi trạng thái ================= */

export function tdSend(force?: boolean): void {
  if (!tds.td || tds.td.role === "bot" || tds.td.role === "async") return;
  const now = Date.now();
  if (!force && now - tds.sendT < 350) return;
  tds.sendT = now;
  sendPresence({
    td: {
      r: tds.td.code,
      g: tds.td.id,
      lv: tds.td.lv,
      sd: tds.td.seed,
      st: tds.td.st,
      t0: tds.td.t0 || 0,
      k: tds.td.k || 0,
      ok: tds.td.ok || 0,
      tot: tds.td.tot || 0,
      dn: tds.td.dn ? 1 : 0,
      ms: tds.td.ms || 0,
      inv: tds.td.inv || "",
    },
  });
}

export function tdLeave(): void {
  if (tds.tick) {
    clearInterval(tds.tick);
    tds.tick = null;
  }
  if (tds.bot) {
    clearTimeout(tds.bot);
    tds.bot = null;
  }
  const had = tds.td && tds.td.role !== "bot" && tds.td.role !== "async";
  tds.td = null;
  tds.g = null;
  if (had) sendPresence({ td: { st: "x" } });
}

/** td.js `tdAbsorb` — sanitize peer `td` field, fire invite cards. */
export function tdAbsorb(o: PlayerState, pr: Record<string, unknown>): void {
  const p = o as TdPeer;
  p.nw = typeof pr.nw === "string" ? pr.nw.slice(0, 12) : "";
  p.uid = typeof pr.u === "string" ? pr.u.slice(0, 64) : "";
  p.ao = pr.ao === true;
  const t = pr.td as Partial<TdWire> | undefined;
  if (!t || typeof t !== "object" || t.st === "x") {
    p.td = null;
    return;
  }
  const r = typeof t.r === "string" && /^[A-Z0-9]{4}$/.test(t.r) ? t.r : "";
  if (!r || !(TD_G as readonly string[]).includes(t.g as string)) {
    p.td = null;
    return;
  }
  p.td = {
    r,
    g: t.g as string,
    lv: [1, 2, 3].includes(t.lv as number) ? (t.lv as number) : 1,
    sd: Math.max(1, Math.min(99999999, +((t.sd as number) || 1))),
    st: ["w", "r", "go"].includes(t.st as string) ? (t.st as TdWire["st"]) : "w",
    t0: +((t.t0 as number) || 0),
    k: Math.max(0, Math.min(20, ((t.k as number) | 0) || 0)),
    ok: Math.max(0, Math.min(20, ((t.ok as number) | 0) || 0)),
    tot: Math.max(0, Math.min(20, ((t.tot as number) | 0) || 0)),
    dn: t.dn ? 1 : 0,
    ms: Math.max(0, Math.min(3600000, +((t.ms as number) || 0))),
    inv: typeof t.inv === "string" ? t.inv.slice(0, 64) : "",
  };
  // my opponent just finished: keep it even if their "left" arrives before my next check
  if (tds.td && p.td.r === tds.td.code && p.td.dn && p.uid !== ls.get("nh:uid")) tds.td.oppLast = { ...p.td };
  if (p.td.inv && (p.td.inv === myTok || p.td.inv === ls.get("nh:uid")) && p.td.st === "w" && p._tdInv !== p.td.r) {
    p._tdInv = p.td.r;
    tdInvite(p);
  }
}

/** td.js `tdInvite` — floating invite card (React: `useTd.invite` + TdLayer). */
export function tdInvite(o: TdPeer): void {
  if (tds.td || !o.td) return;
  if (lockKind("g1")) return; // Khu vui chơi still locked for me: card rights are personal (spec §6.1–6.2, plan 21.9)
  const G = GAMES[o.td.g];
  if (!G) return;
  const inv: TdInvite = { key: `${o.td.r}:${o.n}`, n: o.n, g: o.td.g, r: o.td.r, gameName: G.name };
  useTd.getState().setInvite(inv);
  try {
    sfx("ok");
  } catch {
    /* noop */
  }
  setTimeout(() => {
    const cur = useTd.getState().invite;
    if (cur && cur.key === inv.key) useTd.getState().setInvite(null);
  }, 30000);
}

/** td.js `tdOpp` — live opponent lookup (or the synthetic bot/async one). */
export function tdOpp(): TdPeer | TdOppStat | null {
  if (!tds.td) return null;
  if (tds.td.role === "bot" || tds.td.role === "async") return tds.td.opp || null;
  const S = tds.td;
  let f: TdPeer | null = null;
  for (const p of tdPeers()) {
    if (p.td && p.td.r === S.code && (S.role === "host" ? p.td.st !== "w" : true) && (!S.oppNw || p.uid === S.oppNw || p.nw === S.oppNw)) f = p;
  }
  return f;
}

/** Normalise a live peer / synthetic opponent into progress stats (`o.td||o`). */
export function tdOppStat(o: TdPeer | TdOppStat | null): TdOppStat | null {
  if (!o) return null;
  return (((o as TdPeer).td as TdOppStat | null | undefined) || o) as TdOppStat;
}
