/** Learner activity stats in `nh:stats` (days, badges, wins…) — spec §14.5, §20. */
import { ls } from "@/lib/storage";
import { dstr } from "@/lib/helpers";
import { nowDate } from "@/lib/clock";

export interface Stats {
  days: string[];
  ai: number;
  read: string[];
  greet: number;
  classes: string[];
  quizPerfect: number;
  wins: { match: number; build: number; order: number; tone: number };
  perfect: Record<string, number>;
  badges: Record<string, string>;
}

const STAT0 = (): Stats => ({
  days: [],
  ai: 0,
  read: [],
  greet: 0,
  classes: [],
  quizPerfect: 0,
  wins: { match: 0, build: 0, order: 0, tone: 0 },
  perfect: {},
  badges: {},
});

export function stats(): Stats {
  const o = ls.getJSON<Partial<Stats>>("nh:stats", {}) || {};
  const d = STAT0();
  return Object.assign(d, o, {
    wins: Object.assign(d.wins, o.wins || {}),
    perfect: Object.assign({}, o.perfect || {}),
    badges: Object.assign({}, o.badges || {}),
  });
}

export function saveStats(S: Stats): void {
  ls.setJSON("nh:stats", S);
}

/** Consecutive-day streak of visits ending today (badges "Chăm chỉ"/"Kiên trì"). */
export function streak(S: Stats): number {
  const set = new Set(S.days);
  let n = 0;
  const d = nowDate();
  while (set.has(dstr(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

/** Points ledger: every award key that was already paid (spec §14.1). */
export function ledger(): Record<string, number> {
  return ls.getJSON<Record<string, number>>("nh:ledger", {}) || {};
}

export function saveLedger(L: Record<string, number>): void {
  ls.setJSON("nh:ledger", L);
}
