import type { SupabaseClient, RealtimeChannel } from "@supabase/supabase-js";
import type { PeerChanges, PresenceService } from "./types";
import { supaUid } from "../supabase";
import { syncDiff, applyLive, type Payload, type Seen } from "./peer-merge";

/** Realtime closes a client's channel after 5 presence updates in 30 s. */
const TRACK_GAP = 8000;
/** new topic: older builds (no `q`) stay on "campus2" and never mix with this one */
const TOPIC = "campus3";

/**
 * Supabase Realtime transport.
 * - Every state change goes out at once as a broadcast ("st"): position, emotes,
 *   games. Broadcast has no per-client presence limit.
 * - Presence `track()` (who is online + state for newcomers) runs at most once
 *   per TRACK_GAP with the newest state.
 * - Payloads carry a growing `q` so a lagging presence copy never undoes newer state.
 */
export class SupabasePresence implements PresenceService {
  private client: SupabaseClient;
  private channel: RealtimeChannel | null = null;
  private key: string;
  private peerCb: ((changes: PeerChanges) => void) | null = null;
  private errCb: (() => void) | null = null;
  /** newest payload sent — tracked when allowed, and again after a rejoin */
  private last: Payload | null = null;
  private seq = 0;
  private lastTrack = 0;
  private trackTimer: ReturnType<typeof setTimeout> | null = null;
  /** set by disconnect(): this instance is finished and must not report drops */
  private closed = false;
  connected = false;

  constructor(client: SupabaseClient) {
    this.client = client;
    this.key = `${supaUid()}:${crypto.randomUUID()}`;
  }

  async connect(): Promise<boolean> {
    try {
      // client.channel() hands back an existing channel with the same topic —
      // even one still closing — so wait until any old one is really gone.
      const old = this.client.getChannels().find((c) => c.topic === `realtime:${TOPIC}`);
      if (old) await this.client.removeChannel(old);
      if (this.closed) return false;
      const ch = this.client.channel(TOPIC, { config: { presence: { key: this.key } } });
      this.channel = ch;
      // Handlers must be attached before subscribe() (supabase-js requirement).
      const seen: Seen = new Map();
      ch.on("presence", { event: "sync" }, () => {
        if (this.closed) return;
        const c = syncDiff(seen, ch.presenceState<Payload>(), this.key);
        if (c.joined.length || c.updated.length || c.left.length) this.peerCb?.(c);
      });
      ch.on("broadcast", { event: "st" }, ({ payload }) => {
        if (this.closed) return;
        const { key, ...st } = (payload || {}) as Payload;
        const p = applyLive(seen, key, st, this.key);
        if (p) this.peerCb?.({ joined: [], updated: [p], left: [] });
      });
      ch.on("system", {}, (pkt) => {
        if (!this.closed && (pkt.status === "error" || pkt.status === "CHANNEL_ERROR" || pkt.status === "TIMED_OUT")) this.errCb?.();
      });
      let first = true;
      const ok = await new Promise<boolean>((resolve) => {
        ch.subscribe((status) => {
          if (this.closed) return resolve(false);
          if (status === "SUBSCRIBED") {
            this.connected = true;
            // rejoined after a drop: announce myself again so others see me
            if (!first) this.scheduleTrack();
          } else if (status === "CLOSED" || status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
            this.connected = false;
            if (!first) this.errCb?.();
          }
          if (first) {
            first = false;
            resolve(status === "SUBSCRIBED");
          }
        });
      });
      this.connected = ok;
      return ok;
    } catch {
      return false;
    }
  }

  disconnect(): void {
    this.closed = true;
    if (this.trackTimer) clearTimeout(this.trackTimer);
    const ch = this.channel;
    this.channel = null;
    this.connected = false;
    if (ch) void this.client.removeChannel(ch);
  }

  async send(payload: Payload): Promise<void> {
    this.seq = Math.max(this.seq + 1, Date.now());
    const msg = { ...payload, q: this.seq };
    this.last = msg;
    if (!this.channel || !this.connected) return;
    void this.channel.send({ type: "broadcast", event: "st", payload: { key: this.key, ...msg } });
    this.scheduleTrack();
  }

  /** Track the newest state now, or as soon as the presence limit allows. */
  private scheduleTrack(): void {
    if (this.trackTimer) return;
    const wait = Math.max(0, this.lastTrack + TRACK_GAP - Date.now());
    this.trackTimer = setTimeout(() => {
      this.trackTimer = null;
      if (this.closed || !this.channel || !this.connected || !this.last) return;
      this.lastTrack = Date.now();
      void this.channel.track(this.last);
    }, wait);
  }

  onPeers(cb: (changes: PeerChanges) => void, onError?: () => void): void {
    this.peerCb = cb;
    this.errCb = onError || null;
  }
}
