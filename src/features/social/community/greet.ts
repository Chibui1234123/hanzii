/** Greeting new learners and absorbing peer community fields (spec §18.3). */
import { isFresh } from "@/services/presence/fresh";
import { usePlayer } from "@/stores/player";
import { toast } from "@/stores/ui";
import { ls } from "@/lib/storage";
import { dstr } from "@/lib/helpers";
import { callHook, emitHook } from "@/services/hooks";
import { emote } from "@/services/emotes";
import type { PlayerState } from "@/types/player";
import { bumpSocial, type CommPeer, type HvDoc } from "./types";
import { myTok } from "./identity";
import { gpAbsorb, gpAfter } from "./group";
import { commAfter } from "./sync";

export interface GreetItem {
  token: string;
  name: string;
}

export const greetQ: GreetItem[] = [];
/** Newcomers skipped ("Để sau" / timed out) this session: not asked again (28/11). */
export const greetSkipped = new Set<string>();

const greeted = () => ls.getJSON<string[]>("nh:greeted", []) || [];

function queueNewbie(o: CommPeer): void {
  const tok = o.newbie_token!;
  if (greeted().includes(tok) || greetSkipped.has(tok) || greetQ.some((x) => x.token === tok)) return;
  greetQ.push({ token: tok, name: o.n });
  emitHook("commGreet");
}

/** Remember a new learner as greeted (each one only once). */
export function greetDone(g: GreetItem): void {
  ls.setJSON("nh:greeted", [...greeted(), g.token].slice(-200));
}

/** Merge per-peer community fields on each presence update. */
export function commAbsorb(o: PlayerState, pr: Record<string, unknown>): void {
  const co = o as CommPeer;
  gpAbsorb(co, pr);
  callHook("tdAbsorb", o, pr);
  co.rp = !!pr.rp;
  co.newbie_token = typeof pr.nw === "string" ? pr.nw.slice(0, 12) : "";
  if (pr.hv && typeof pr.hv === "object") {
    co.hv = pr.hv as HvDoc;
    gpAfter();
    commAfter();
  }
  const gr = pr.gr as { tok?: string; t?: number } | undefined;
  if (isFresh(`${pr.u}|${o.n}`, "gr", gr?.t) && gr && gr.tok === myTok) {
    co.greet_ts = gr.t;
    toast(`👋 ${o.n} chào bạn! 你好！`);
    usePlayer.getState().award(`duocchao:${o.n}:${dstr()}`, 1, "được bạn học chào");
    emote(o, "wave");
  }
  if (co.newbie_token && co.newbie_token !== myTok) queueNewbie(co);
  bumpSocial();
}
