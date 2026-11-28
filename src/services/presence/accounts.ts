/**
 * One person per account (plan 21.8): the same account open on two devices
 * shows ONE avatar (the newest device) and counts once. Its other devices go
 * to `shadow`: their game / duel state is still read, but they are not drawn,
 * listed or counted. When the shown device leaves, another one takes its place
 * silently. My own account on another device is ignored here.
 */
import { usePresence } from "@/stores/presence";
import type { PlayerState } from "@/types/player";
import type { PeerInfo } from "./types";

export const shadow = new Map<string, PlayerState>();
const acctOf = new Map<string, string>(); // peer → account
const active = new Map<string, string>(); // account → peer shown

const acctId = (p: PeerInfo) => String((p.presence as { u?: unknown } | undefined)?.u || "") || "peer:" + p.peer;

export interface Route {
  into: Map<string, PlayerState>;
  /** no "vừa vào trung tâm" (a device of someone already here) */
  quiet: boolean;
}

/** Where this peer's state goes; null = my own other device (ignored). */
export function routePeer(p: PeerInfo, joined: boolean, myUid: string): Route | null {
  const others = usePresence.getState().others;
  const a = acctId(p);
  if (acctOf.has(p.peer) && acctOf.get(p.peer) !== a) dropPeer(p.peer); // account changed on that tab
  acctOf.set(p.peer, a);
  if (myUid && a === myUid) return null;
  const cur = active.get(a);
  if (!cur || cur === p.peer) {
    active.set(a, p.peer);
    return { into: others, quiet: false };
  }
  if (!joined) return { into: shadow, quiet: true };
  // a newer device of an account already shown: show it, hide the older one
  const old = others.get(cur);
  others.delete(cur);
  if (old) shadow.set(cur, old);
  active.set(a, p.peer);
  return { into: others, quiet: true };
}

/** A device left. True when the account is gone (show "đã rời đi"). */
export function dropPeer(peer: string): boolean {
  const others = usePresence.getState().others;
  const a = acctOf.get(peer);
  acctOf.delete(peer);
  shadow.delete(peer);
  const wasShown = others.delete(peer);
  if (!a || active.get(a) !== peer) return false;
  active.delete(a);
  for (const [q, b] of acctOf) {
    const o = shadow.get(q);
    if (b === a && o) {
      shadow.delete(q);
      others.set(q, o);
      active.set(a, q);
      return false;
    }
  }
  return wasShown;
}

/** Reconnect: start over. */
export function resetAccounts(): void {
  shadow.clear();
  acctOf.clear();
  active.clear();
}
