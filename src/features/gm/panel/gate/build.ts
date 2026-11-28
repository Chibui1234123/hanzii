/** Thầy Vương gate (spec §7.7): 10 rounds from the lessons of the stage — 4 words, 4 situations, 2 listening. */
import type { Word } from "@/types/lesson";
import type { GtQuizItem } from "@/types/gt";
import { shuffle } from "@/lib/helpers";
import { GT_LESSONS } from "@/data/gt-data";
import { gmGateRange } from "../../state";

export const HP = 10;
export const WIN = 8;
export const HANZI = /[一-鿿]/;

export type GateQ = { t: "w"; w: Word } | { t: "q"; x: GtQuizItem } | { t: "l"; w: [string, string] };

export interface GateSet {
  Q: GateQ[];
  ws: Word[];
  say: [string, string][];
}

export function buildGate(g: number): GateSet {
  const [a, b] = gmGateRange(g);
  const ws: Word[] = [];
  const qz: GtQuizItem[] = [];
  const say: [string, string][] = [];
  for (let i = a; i <= b; i++) {
    const L = GT_LESSONS[i];
    if (!L) continue;
    ws.push(...L.words);
    qz.push(...L.quiz);
    say.push(...L.say);
  }
  const Q: GateQ[] = shuffle([
    ...shuffle(ws).slice(0, 4).map((w): GateQ => ({ t: "w", w })),
    ...shuffle(qz).slice(0, 4).map((x): GateQ => ({ t: "q", x })),
    ...shuffle(say).slice(0, 2).map((w): GateQ => ({ t: "l", w })),
  ]);
  return { Q, ws, say };
}

export interface Round {
  it: GateQ;
  kind: "w" | "q" | "l";
  right: string;
  qtxt: string;
  opts: string[];
  talk: { zh: string; vi: string };
}

/** Options and Thầy's line for one round. */
export function makeRound(it: GateQ | undefined, S: GateSet): Round | null {
  if (!it) return null;
  if (it.t === "w") {
    const right = it.w[2];
    const opts = shuffle([right, ...shuffle(S.ws.filter((x) => x[2] !== right).map((x) => x[2])).slice(0, 3)]);
    return { it, kind: "w", right, qtxt: it.w[0], opts, talk: { zh: "这个是什么意思？", vi: "Chữ này nghĩa là gì?" } };
  }
  if (it.t === "q") {
    const right = it.x[1][0];
    return { it, kind: "q", right, qtxt: it.x[0], opts: shuffle(it.x[1].slice()), talk: { zh: "你怎么说？", vi: "Em sẽ nói thế nào?" } };
  }
  const right = it.w[0];
  const opts = shuffle([right, ...shuffle(S.say.filter((x) => x[0] !== right).map((x) => x[0])).slice(0, 2)]);
  return { it, kind: "l", right, qtxt: "🔊 (câu nghe)", opts, talk: { zh: "听！我说什么？", vi: "Nghe này! Thầy nói gì?" } };
}
