/**
 * Player store: identity, total points, awards (spec §2, §14.1).
 * Every point change goes through `gain()`: x2 during the study hour,
 * toast, publish to the shared table, badge check. Points never go down.
 */
import { create } from "zustand";
import type { PlayerState } from "@/types/player";
import { COLORS } from "@/types/player";
import { ls } from "@/lib/storage";
import { dstr } from "@/lib/helpers";
import { callHook, emitHook, onHook } from "@/services/hooks";
import { unlocked } from "@/lib/curriculum";
import { me as engineMe } from "@/game/engine/state";
import { useUi } from "../ui";
import { stats, saveStats, ledger, saveLedger, type Stats } from "./stats";
import { newBadges } from "./badges";

export { COLORS };
export { stats, streak, ledger, type Stats } from "./stats";
export { BADGES, type Badge, type BadgeCtx } from "./badges";

interface PlayerStore {
  /** THE mutable player object — engine/state.ts holds the same reference.
   *  Subscribe to `meSeq` (not `me`) to react to meta changes (name/hair/cl). */
  me: PlayerState;
  meSeq: number;
  entered: boolean;
  points: number;
  badgeCount: number;

  join(nick: string, color: string, hair: number): void;
  setMe(patch: Partial<PlayerState>): void;
  /** Idempotent per ledger key (null = always), x2 during the study hour. */
  award(key: string | null, n: number, why: string): boolean;
  bump(fn: (S: Stats) => void): void;
  checkBadges(): void;
  totalWords(): number;
}

/** Study hour 20:00–21:00 in class with ≥1 classmate → x2 (spec §14.1). */
function studyHourMul(): number {
  const inHour = callHook<boolean>("studyHour");
  const mates = callHook<number>("classMates") ?? 0;
  return inHour && mates > 0 ? 2 : 1;
}

export const usePlayer = create<PlayerStore>((set, get) => {
  /** Add points (after the ledger check). Returns the amount actually given. */
  const gain = (n: number, why: string): number => {
    if (n <= 0) return 0;
    if (callHook("isAdminAccount")) return 0; // admins are not players (008_admin.sql)
    // close the ISO week before adding, so new points count for the new week
    callHook("wkRoll");
    const mul = studyHourMul();
    const amount = n * mul;
    const points = get().points + amount;
    ls.set("nh:pts", String(points));
    set({ points });
    useUi.getState().toast(`+${amount} điểm: ${why}${mul > 1 ? " – x2 giờ học chung" : ""}`);
    emitHook("commSync");
    emitHook("sendMove", true);
    emitHook("progPaint");
    get().checkBadges();
    return amount;
  };

  return {
    me: engineMe,
    meSeq: 0,
    entered: false,
    points: Number(ls.get("nh:pts")) || 0,
    badgeCount: Object.keys(stats().badges).length,

    join: (nick, color, hair) => {
      const me = get().me;
      me.n = nick;
      me.c = color;
      me.h = hair;
      ls.set("nh:n", nick);
      ls.set("nh:c", color);
      ls.set("nh:h", String(hair));
      // spawn at the school gate: x = 740 ± 40, y = 900 (spec §2)
      me.x = 740 + Math.random() * 80 - 40;
      me.y = 900;
      set((s) => ({ meSeq: s.meSeq + 1, entered: true }));
      setTimeout(() => {
        get().bump((S) => {
          if (!S.days.includes(dstr())) S.days.push(dstr());
          S.days = S.days.slice(-90);
        });
        get().award(`checkin:${dstr()}`, 5, "điểm danh hôm nay");
      }, 900);
    },

    setMe: (patch) => {
      Object.assign(get().me, patch);
      set((s) => ({ meSeq: s.meSeq + 1 }));
    },

    award: (key, n, why) => {
      if (!get().entered) return false;
      if (key) {
        const L = ledger();
        if (L[key]) return false;
        L[key] = 1;
        saveLedger(L);
      }
      if (key?.startsWith("read:")) {
        const S = stats();
        if (!S.read.includes(dstr())) S.read.push(dstr());
        saveStats(S);
      }
      const amt = gain(n, why);
      if (key && amt) emitHook("pointsAward", key, n, amt / n); // server counts it (plan 22.2)
      return true;
    },

    bump: (fn) => {
      const S = stats();
      fn(S);
      saveStats(S);
      get().checkBadges();
    },

    checkBadges: () => {
      if (!get().entered) return;
      const S = stats();
      const got = newBadges(S, { points: get().points, words: get().totalWords() });
      if (!got.length) return;
      got.forEach((b) => (S.badges[b.id] = dstr()));
      saveStats(S);
      set({ badgeCount: Object.keys(S.badges).length });
      const L = ledger();
      got.forEach((b) => {
        const key = `badge:${b.id}`;
        if (L[key]) return;
        L[key] = 1;
        const amt = gain(10, `${b.e} Huy hiệu mới: ${b.t}`);
        if (amt) emitHook("pointsAward", key, 10, amt / 10);
      });
      saveLedger(L);
    },

    totalWords: () => [1, 2, 3].reduce((a, lv) => a + (ls.get("nh:start" + lv) ? unlocked(lv) : 0), 0),
  };
});

/** Server total after awards were checked (services/points): show that number. */
onHook("pointsTotal", (t) => {
  const total = Math.max(0, Math.round(Number(t) || 0));
  if (total === usePlayer.getState().points) return;
  ls.set("nh:pts", String(total));
  usePlayer.setState({ points: total });
  emitHook("progPaint");
});
