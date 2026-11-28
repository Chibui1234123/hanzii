/** Thách đấu (spec §13.5): hook wiring. */
export type { TdPeer, TdState } from "./state";
export { TdLayer } from "./views";
export { getTd } from "./session";
export * from "./util";
export * from "./wire";
export * from "./lobby";
export * from "./result";
export * from "./bot";
import { useUi } from "@/stores/ui";
import { onHook, registerHook } from "@/services/hooks";
import type { PlayerState } from "@/types/player";
import { tds } from "./session";
import { tdPanel } from "./lobby";
import { tdProg } from "./result";
import { tdAbsorb, tdLeave } from "./wire";
import { lockKind } from "@/features/nv/locks";

/* ================= hook wiring ================= */

registerHook("tdPanel", (id, lv) => tdPanel(String(id), Number(lv) || 0));
registerHook("tdProg", (k, ok) => tdProg(Number(k) || 0, Number(ok) || 0));
registerHook("tdActive", () => !!tds.g);
registerHook("arcMine", () => lockKind("g1") === null); // published as presence `ao`
registerHook("tdDone", (id, score, total) => {
  // games.js `gameDone` tds.g branch — fire the duel completion callback
  if (tds.g && tds.g.id === String(id)) {
    const g = tds.g;
    tds.g = null;
    setTimeout(() => g.onDone({ ok: Number(score) || 0, total: Number(total) || 0, ms: Math.round(performance.now() - g.t0) }), 0);
  }
});
registerHook("tdAbsorb", (o, pr) => tdAbsorb(o as PlayerState, (pr || {}) as Record<string, unknown>));
// Fallback when the social feature doesn't funnel commAbsorb → tdAbsorb.
onHook("commAbsorb", (o, pr) => tdAbsorb(o as PlayerState, (pr || {}) as Record<string, unknown>));

// td.js `dlg "close" → tdLeave` — covers phases after the tick already stopped.
useUi.subscribe((s, prev) => {
  if (!s.room.open && prev.room.open && tds.td) tdLeave();
});
