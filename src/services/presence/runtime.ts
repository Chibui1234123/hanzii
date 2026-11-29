/** Presence runtime (spec §18.1–18.2): send my state (60 ms throttle), connect, online status. */
import { usePresence, countText } from "@/stores/presence";
import { usePlayer } from "@/stores/player";
import { emitHook, onHook, callHook } from "@/services/hooks";
import { ls } from "@/lib/storage";
import type { PeerInfo, PresenceService } from "./types";
import { SoloPresence } from "./solo";
import { permActive } from "@/services/entitlement";
import { absorb } from "./absorb";
import { routePeer, dropPeer, resetAccounts } from "./accounts";

export let room: PresenceService = new SoloPresence();
export let firstDel = true;
export let lastSend = 0;
export let connectTask: Promise<void> | null = null;
export let stopEnteredSub: (() => void) | null = null;

/**
 * Sticky extra presence fields (qz/ch/rp/gr/a/s/hv…), merged into every
 * tracked payload — same semantics as the original `room.presence({…})`
 * merge API (receivers dedupe events by their `t` timestamp).
 */
export const extra: Record<string, unknown> = {};

export const hasRoom = () => room.connected;

/** presence.js `room.presence(patch)` — merge extra fields then broadcast. */
export function sendPresence(patch: Record<string, unknown>): void {
  if (!room.connected) return;
  Object.assign(extra, patch);
  sendMove(true);
}

/** presence.js `sendMove` — full state payload, at most every 200 ms while walking (broadcast quota). */
export function sendMove(force?: boolean): void {
  if (!room.connected || !usePlayer.getState().entered) return;
  const now = performance.now();
  if (!force && now - lastSend < 200) return;
  lastSend = now;
  const { me, points, badgeCount } = usePlayer.getState();
  Promise.resolve(
    room.send({
      x: Math.round(me.x),
      y: Math.round(me.y),
      d: me.d,
      m: me.m,
      sc: me.sc,
      seat: me.seat,
      p: Math.max(0, Math.round(points)),
      b: badgeCount,
      h: me.h,
      cl: me.cl,
      fl: me.fl || "",
      ac: me.ac || "0,0,0,0",
      n: me.n,
      c: me.c,
      nw: (callHook<string>("newbieTok") as string) || "",
      gp: (callHook<string>("gpCode") as string) || "",
      u: ls.get("nh:uid") || "",
      vip: permActive(),
      ad: callHook("isAdminAccount") === true,
      ao: callHook<boolean>("arcMine") === true,
      ...extra,
    }),
  ).catch(() => {});
}


let retries = 0;

/** Connect with the best available transport (Supabase if configured, else solo). */
export function connectPresence(): Promise<void> {
  if (room.connected) return Promise.resolve();
  if (connectTask) return connectTask;
  const task = (async () => {
    const { getSupabase } = await import("../supabase");
    const client = getSupabase();
    if (client) {
      const { SupabasePresence } = await import("./supabase");
      room = new SupabasePresence(client);
    } else {
      room = new SoloPresence();
    }
    const { connectScores } = await import("../scores");
    connectScores();
    const ok = await room.connect();
    const { setOnline } = usePresence.getState();
    if (!ok) {
      // e.g. login swapped the auth token while connecting → try again (max 5 times)
      setOnline("Chế độ một mình", false);
      room.disconnect();
      if (client && retries++ < 5) setTimeout(() => void connectPresence(), 2000 * retries);
      return;
    }
    retries = 0;
    setOnline("Đã kết nối", true);
    room.onPeers(
      (ch) => {
        const q = firstDel;
        firstDel = false;
        const me = ls.get("nh:uid") || "";
        const take = (p: PeerInfo, joined: boolean) => {
          const r = routePeer(p, joined, me);
          if (r) absorb(p, q || r.quiet, r.into);
        };
        ch.joined.forEach((p) => take(p, true));
        ch.updated.forEach((p) => take(p, false));
        ch.left.forEach((p) => {
          const o = usePresence.getState().others.get(p.peer);
          if (dropPeer(p.peer) && o) emitHook("sys", `${o.n} đã rời đi`);
        });
        setOnline(countText(usePlayer.getState().entered), true);
      },
      () => {
        setOnline("Mất kết nối, đang kết nối lại…", false);
        reconnectSoon();
      },
    );
    if (!stopEnteredSub) {
      stopEnteredSub = usePlayer.subscribe((s, prev) => {
        if (s.entered && !prev.entered) {
          setOnline(countText(true), true);
          sendMove(true);
        }
      });
    }
    if (usePlayer.getState().entered) sendMove(true);
  })();
  connectTask = task;
  return task.finally(() => {
    if (connectTask === task) connectTask = null;
  });
}

/** Drop the dead channel and connect again (after a drop, or when the tab comes back). */
function reconnectSoon(ms = 3000): void {
  setTimeout(() => {
    if (room.connected || document.visibilityState !== "visible") return;
    room.disconnect();
    usePresence.getState().others.clear();
    resetAccounts();
    firstDel = true;
    retries = 0;
    void connectPresence();
  }, ms);
}

if (typeof document !== "undefined")
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && !room.connected && usePlayer.getState().entered) reconnectSoon(300);
  });

/** Wire sendMove hook so stores can trigger broadcasts without importing us. */
onHook("sendMove", (force) => sendMove(!!force));

setTimeout(() => {
  if (!room.connected) usePresence.getState().setOnline("Chế độ một mình", false);
}, 10000);
