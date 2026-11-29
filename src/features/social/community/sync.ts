/**
 * Publish my `hv` row and read everyone's (spec §18.6). Writes are merged
 * and delayed 2.5 s; the presence `hv` field carries the same doc live.
 */
import { me } from "@/game/engine/state";
import { usePlayer } from "@/stores/player";
import { usePresence } from "@/stores/presence";
import { toast } from "@/stores/ui";
import { ls } from "@/lib/storage";
import { wkId } from "@/lib/helpers";
import { now } from "@/lib/clock";
import { callHook } from "@/services/hooks";
import { sendPresence } from "@/services/presence/runtime";
import { permActive } from "@/services/entitlement";
import { COMM, bumpSocial, type CommPeer, type HvDoc } from "./types";
import { cuidNow } from "./identity";
import { lastWeek, wkPoints } from "./week";
import { GP } from "./group";

/** My public row. */
export function myHvDoc(): HvDoc {
  const points = usePlayer.getState().points;
  return {
    id: cuidNow() || "me",
    hsk_level: Number(ls.get("nh:lv")) || 1,
    week: wkId(),
    week_points: wkPoints(),
    total_points: Math.round(points),
    nickname: me.n,
    color: me.c || "",
    last_seen: now(),
    group_code: GP.code || "",
    group_name: GP.owner ? GP.name : "",
    is_group_owner: GP.owner ? 1 : 0,
    kicked_members: GP.owner ? GP.kick || [] : [],
    joined_at: GP.joined || 0,
    group_is_public: GP.owner ? (GP.pub === false ? 0 : 1) : 0,
    vip: permActive(),
    ab: ls.getJSON<HvDoc["ab"]>("nh:arcwk", {}) || {},
    lw: lastWeek(),
  };
}

/** All rows: mine + online peers + rows from the shared table. */
export function commDocs(): HvDoc[] {
  const docs: HvDoc[] = [];
  const seen = new Set<string>();
  const push = (h: HvDoc, id: string) => {
    const k = id || h.id || "";
    if (seen.has(k)) return;
    seen.add(k);
    docs.push({ ...h, id: k });
  };
  if (usePlayer.getState().entered && !callHook("isAdminAccount")) push(myHvDoc(), cuidNow() || "me");
  usePresence.getState().others.forEach((o) => {
    if ((o as { ad?: boolean }).ad) return; // admins are left out of boards
    const h = (o as CommPeer).hv;
    if (h) push(h, (o as CommPeer).peer_uid || h.id || "");
  });
  const dbDocs = callHook<Map<string, HvDoc> | undefined>("scoreDocs");
  if (dbDocs) dbDocs.forEach((h, id) => push(h as HvDoc, id));
  return docs;
}

/** School weekly total: only rows of THIS ISO week (spec §14.6). */
export function commTotal(): number {
  const wk = wkId();
  return commDocs().reduce((a, d) => a + (d.week === wk ? Number(d.week_points) || 0 : 0), 0);
}

let lastSig = "";
let timer: ReturnType<typeof setTimeout> | null = null;

/** Forget the last signature so the next sync always publishes. */
export const resetSyncSig = () => {
  lastSig = "";
};

/** Publish my row (2.5 s merge, skip if unchanged). */
export function commSync(): void {
  if (!usePlayer.getState().entered || callHook("isAdminAccount")) return; // admins publish no score card
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    const d = myHvDoc();
    const { last_seen: _t, ...rest } = d;
    void _t;
    const sig = JSON.stringify(rest);
    if (sig === lastSig) return;
    lastSig = sig;
    sendPresence({ hv: d });
    callHook("commPublish", d);
    bumpSocial();
  }, 2500);
}

/** After any peer update: school weekly challenge +20 once a week. */
export function commAfter(): void {
  if (!usePlayer.getState().entered) return;
  const wk = wkId();
  if (commTotal() >= COMM.goal && wkPoints() > 0 && ls.get("nh:tuan") !== wk) {
    ls.set("nh:tuan", wk);
    setTimeout(() => {
      usePlayer.getState().award(`tuan:${wk}`, 20, "cả trường đạt thử thách tuần");
      toast("🎉 Cả trường đã đạt mục tiêu tuần! Khuôn viên được trang trí mừng.");
    }, 800);
  }
  callHook("nvPaint");
  bumpSocial();
}
