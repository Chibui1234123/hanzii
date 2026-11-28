/**
 * Invite cards (spec §17.3): each kind shows at most once (`nh:fbp`), waits
 * while a dialog is open, is dropped after 2 min (buy invite: 10 min).
 */
import { create } from "zustand";
import { usePlayer } from "@/stores/player";
import { useUi } from "@/stores/ui";
import { ls } from "@/lib/storage";
import { dstr } from "@/lib/helpers";
import { now } from "@/lib/clock";
import { permActive } from "@/services/entitlement";
import { gmStreak } from "../gt-share";
import { fbStat } from "./core";

export interface FbQ {
  key: string;
  msg: string;
  t: number;
  /** "buy" = "Xem Thẻ học viên" button instead of "Nhắn trung tâm" */
  kind: "fb" | "buy";
}

interface FbStore {
  card: FbQ | null;
  setCard(c: FbQ | null): void;
}

export const useFb = create<FbStore>((set) => ({ card: null, setCard: (card) => set({ card }) }));

export const fbSeen = () => ls.getJSON<Record<string, string>>("nh:fbp", {});

let queued: FbQ | null = null;

/** Queue an invite card once per `key`. */
export function fbNudge(key: string, msg: string, kind: FbQ["kind"] = "fb"): void {
  if (kind === "buy" && permActive()) return;
  const S = fbSeen();
  if (S[key]) return;
  S[key] = dstr();
  ls.setJSON("nh:fbp", S);
  queued = { key, msg, t: now(), kind };
}

setInterval(() => {
  if (!queued || !usePlayer.getState().entered) return;
  const ui = useUi.getState();
  if (ui.room.open || ui.buyOpen || ui.acadOpen) {
    const maxWait = queued.kind === "buy" ? 600000 : 120000;
    if (now() - queued.t > maxWait) queued = null;
    return;
  }
  const q = queued;
  queued = null;
  fbStat(q.key, "s");
  useFb.getState().setCard(q);
}, 1200);

setTimeout(() => {
  if (usePlayer.getState().entered && gmStreak() >= 3)
    fbNudge("chuoi-3", `Chuỗi ${gmStreak()} ngày rồi, giỏi quá! Nhắn NowHanzi để được giáo viên tư vấn lộ trình 1-1 miễn phí nhé.`);
}, 8000);
