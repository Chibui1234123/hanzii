/** Study groups: state, members, leader rules, cheers (spec §18.4). */
import { isFresh } from "@/services/presence/fresh";
import { me } from "@/game/engine/state";
import { usePresence } from "@/stores/presence";
import { toast } from "@/stores/ui";
import { ls } from "@/lib/storage";
import { wkId, dstr } from "@/lib/helpers";
import { now } from "@/lib/clock";
import { clsName } from "@/game/world/geometry";
import { callHook } from "@/services/hooks";
import { sendMove, sendPresence } from "@/services/presence/runtime";
import type { PlayerState } from "@/types/player";
import { GP_CHEERS, GP_MAX, bumpSocial, type CommPeer, type HvDoc } from "./types";
import { cuidNow } from "./identity";
import { commDocs, commSync, resetSyncSig } from "./sync";

export interface GpState {
  code: string;
  name: string;
  owner: boolean;
  kick: string[];
  joined: number;
  pub?: boolean;
}

const EMPTY = (): GpState => ({ code: "", name: "", owner: false, kick: [], joined: 0 });

/** My group (live binding — replace only through gpSet/gpReset). */
export let GP: GpState = ls.getJSON<GpState | null>("nh:gp", null) || EMPTY();

export const gpReset = () => {
  GP = EMPTY();
};
export const gpSet = (g: GpState) => {
  GP = g;
};
export const gpCode = () => GP.code || "";

export function gpNewCode(): string {
  const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 6; i++) s += A[Math.floor(Math.random() * A.length)];
  return s;
}

export function gpSave(): void {
  ls.setJSON("nh:gp", GP);
  resetSyncSig();
  commSync();
  sendMove(true);
  gpAfter();
  callHook("nvPaint");
}

export function gpMembers(): HvDoc[] {
  if (!GP.code) return [];
  return commDocs().filter((d) => d.group_code === GP.code);
}

export function gpOwnerDoc(list?: HvDoc[]): HvDoc | undefined {
  return (list || gpMembers()).find((m) => m.is_group_owner);
}

export function gpList(): HvDoc[] {
  const own = gpOwnerDoc();
  const kick = own && Array.isArray(own.kicked_members) ? own.kicked_members : [];
  return gpMembers()
    .filter((m) => !kick.includes(m.id))
    .sort((a, b) => (b.is_group_owner ? 1 : 0) - (a.is_group_owner ? 1 : 0) || (a.joined_at || 0) - (b.joined_at || 0))
    .slice(0, GP_MAX);
}

/** Kicked → leave; leader gone → earliest member becomes leader. */
export function gpAfter(): void {
  if (!GP.code || !cuidNow()) return;
  const own = gpOwnerDoc();
  if (own && own.id !== cuidNow() && own.kicked_members?.includes(cuidNow())) {
    toast("Trưởng nhóm đã mời bạn ra khỏi nhóm " + (own.group_name || GP.name));
    gpReset();
    gpSave();
    return;
  }
  if (own?.group_name && own.group_name !== GP.name) {
    GP.name = own.group_name;
    ls.setJSON("nh:gp", GP);
  }
  if (!own && !GP.owner) {
    const L = gpList();
    if (L.length && L[0].id === cuidNow()) {
      GP.owner = true;
      GP.kick = [];
      toast("Bạn trở thành trưởng nhóm " + GP.name);
      gpSave();
      return;
    }
  }
  callHook("nvPaint");
  bumpSocial();
}

export function gpOnline(id: string): PlayerState | null {
  for (const o of usePresence.getState().others.values())
    if ((o as CommPeer).peer_uid && (o as CommPeer).peer_uid === id) return o;
  return null;
}

const WHERE: Record<number, string> = { 2: "Phòng phát âm", 3: "Thư viện", 4: "Văn phòng tuyển sinh", 5: "Nhà sinh hoạt" };

export function gpWhere(o: PlayerState | null): string {
  if (!o) return "";
  if (o.sc === 1) return `Lớp ${clsName(o.cl || 1, o.fl)}`;
  return WHERE[o.sc ?? 0] || "Ngoài sân trường";
}

/** Group page numbers; weekly goal = 100 × members. */
export function gpStats() {
  const members = gpList();
  const wk = wkId();
  const today = dstr();
  const week_points = members.reduce((a, m) => a + (m.week === wk ? Number(m.week_points) || 0 : 0), 0);
  const active_today = members.filter((m) => m.last_seen && dstr(new Date(m.last_seen)) === today).length;
  return { members, week_points, active_today, goal: 100 * Math.max(1, members.length) };
}

let lastCheer = 0;

/** Cheer my group (at least 10 s apart). */
export function gpCheer(k: string): void {
  const t = now();
  if (t - lastCheer < 10000) {
    toast("Đợi chút rồi cổ vũ tiếp nhé");
    return;
  }
  lastCheer = t;
  const txt = (GP_CHEERS.find((c) => c[0] === k) || GP_CHEERS[0])[1];
  me.emo = txt;
  me.emoUntil = performance.now() + 3000;
  sendPresence({ ch: { gp: GP.code, k, t } });
  toast("Đã gửi tới bạn cùng nhóm đang online");
}

export function gpAbsorb(o: CommPeer, pr: Record<string, unknown>): void {
  o.peer_uid = typeof pr.u === "string" ? pr.u.slice(0, 80) : "";
  o.group_code = typeof pr.gp === "string" ? pr.gp.slice(0, 8) : "";
  const ch = pr.ch as { gp?: string; k?: string; t?: number } | undefined;
  if (isFresh(`${pr.u}|${o.n}`, "ch", ch?.t) && ch && GP.code && ch.gp === GP.code) {
    o.cheer_ts = ch.t;
    const txt = (GP_CHEERS.find((c) => c[0] === ch.k) || GP_CHEERS[0])[1];
    o.emo = txt;
    o.emoUntil = performance.now() + 3500;
    toast(`${o.n} cổ vũ nhóm: ${txt}`);
  }
}
