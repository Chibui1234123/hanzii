/** Community constants and shared types (spec §14.6, §18.4, §18.6). */
import { create } from "zustand";
import type { PlayerState } from "@/types/player";

export const COMM = {
  /** study hour 20:00–21:00 (x2 points) */
  hour: [20, 21] as [number, number],
  /** school weekly challenge goal */
  goal: 1000,
  leagues: [
    [0, "Đồng", "🥉"],
    [150, "Bạc", "🥈"],
    [600, "Vàng", "🥇"],
  ] as [number, string, string][],
};

export const GP_MAX = 5;
export const GP_CHEERS: [string, string][] = [
  ["jiayou", "加油! 💪"],
  ["hoc", "Học thôi! 📚"],
  ["gioi", "Giỏi quá! 👏"],
];

/** Last week's points (spec §16: needed to judge the prize after rollover). */
export interface LastWeek {
  wk: string;
  wp: number;
}

/**
 * One row per learner in the shared `hv` table (spec §18.6). Column names are
 * the Supabase ones; spec names in brackets: lop=hsk_level, wk=week,
 * wp=week_points, tot=total_points, n=nickname, c=color, t=last_seen,
 * gp=group_code, gpn=group_name, gpo=is_group_owner, gpk=kicked_members,
 * gj=joined_at, gpp=group_is_public, vip, ab (weekly arcade records), lw.
 */
export interface HvDoc {
  id: string;
  hsk_level: number;
  week: string;
  week_points: number;
  total_points: number;
  nickname: string;
  color: string;
  last_seen: number;
  group_code: string;
  group_name: string;
  is_group_owner: number;
  kicked_members: string[];
  joined_at: number;
  group_is_public: number;
  vip?: boolean;
  ab?: Record<string, { wk: string; s: number }>;
  lw?: LastWeek | null;
}

export interface GpRow {
  code: string;
  name: string;
  member_count: number;
  week_points: number;
  online_count: number;
  mine: boolean;
  pub: boolean;
}

/** Extra community fields kept on remote players. */
export interface CommPeer extends PlayerState {
  peer_uid?: string;
  group_code?: string;
  newbie_token?: string;
  cheer_ts?: number;
  greet_ts?: number;
  hv?: HvDoc;
  qz?: { tb: number; sd: number; t0: number; sc: number; k: number; la: number; g: string; gm: string } | null;
}

/** Cheap reactivity for presence-derived data. */
interface SocialStore {
  seq: number;
  bump(): void;
}
export const useSocial = create<SocialStore>((set) => ({
  seq: 0,
  bump: () => set((s) => ({ seq: s.seq + 1 })),
}));
export const bumpSocial = () => useSocial.getState().bump();
