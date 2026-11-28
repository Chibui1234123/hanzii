/**
 * Pure merge rules for the Supabase presence adapter.
 * Every payload carries `q`, a sequence that only grows per sender. Live state
 * arrives by broadcast at once; presence (throttled to one track per 8 s) can
 * lag behind it, so an older `q` never overwrites newer state.
 */
import type { PeerChanges, PeerInfo } from "./types";

export type Payload = Record<string, unknown>;
export type Seen = Map<string, Payload>;

const seqOf = (p: Payload | undefined) => Number(p?.q) || 0;

/** Presence sync: who joined, who left, and whose presence is newer than what we hold. */
export function syncDiff(seen: Seen, state: Record<string, Payload[]>, self: string): PeerChanges {
  const next: Seen = new Map();
  const joined: PeerInfo[] = [];
  const updated: PeerInfo[] = [];
  const left: PeerInfo[] = [];
  Object.entries(state).forEach(([key, list]) => {
    const pr = list[list.length - 1];
    if (key === self || !pr) return;
    const prev = seen.get(key);
    if (!prev) {
      joined.push({ peer: key, presence: pr });
      next.set(key, pr);
    } else if (seqOf(pr) > seqOf(prev)) {
      updated.push({ peer: key, presence: pr });
      next.set(key, pr);
    } else next.set(key, prev); // presence is older than the live state we already have
  });
  seen.forEach((_v, key) => {
    if (!next.has(key)) left.push({ peer: key });
  });
  seen.clear();
  next.forEach((v, k) => seen.set(k, v));
  return { joined, updated, left };
}

/** Live state by broadcast: accepted only for a known peer and a newer `q`. */
export function applyLive(seen: Seen, key: unknown, st: Payload, self: string): PeerInfo | null {
  if (typeof key !== "string" || key === self) return null;
  const prev = seen.get(key);
  if (!prev || seqOf(st) <= seqOf(prev)) return null;
  seen.set(key, st);
  return { peer: key, presence: st };
}
