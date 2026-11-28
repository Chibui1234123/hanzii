/** Word cards, practice combo, unlocked lessons and the 60-second word pool (spec §15.4). */
import type { Word } from "@/types/lesson";
import { GT_LESSONS, gtLabel } from "@/data/gt-data";
import { usePlayer } from "@/stores/player";
import { toast } from "@/stores/ui";
import { useGm, gmGet, gmSave } from "@/stores/gm";
import { callHook } from "@/services/hooks";
import { sfx } from "@/services/sfx";
import { gmGateOf, gmGatePassed } from "./gates";
import { gtUnlockRule } from "@/lib/gt-unlock";
import { permActive } from "@/services/entitlement";

/* ===== pop animation (gm.js `gmPop`, .gm-pop keyframe via WAAPI) ===== */
export function gmPop(elm: HTMLElement | null): void {
  if (!elm) return;
  if (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  elm.animate(
    [{ transform: "scale(1)" }, { transform: "scale(1.12)", offset: 0.4 }, { transform: "scale(1)" }],
    { duration: 350, easing: "ease-out" },
  );
}

/* ===== thẻ từ (store-backed; gmSetCheck ported on top) ===== */
export const gmCards = () => useGm.getState().cards;
export const gmCardSave = (c?: ReturnType<typeof gmCards>) => useGm.getState().saveCards(c);
export const gmCardSeen = (zh: string) => useGm.getState().cardSeen(zh);

export function gmSetCheck(): void {
  const st = useGm.getState();
  const c = { ...st.cards, sets: { ...st.cards.sets } };
  let changed = false;
  Object.keys(GT_LESSONS).forEach((n) => {
    const ws = GT_LESSONS[+n].words.map((w) => w[0]);
    if (!c.sets[n] && ws.every((z) => c.own[z])) {
      c.sets[n] = 1;
      changed = true;
      const g = { ...gmGet() };
      g.bonus += 20;
      gmSave(g);
      toast(`🃏 Đủ bộ thẻ ${gtLabel(+n)}! +20 xu`);
      sfx("win");
    }
  });
  if (changed) st.saveCards(c);
}

export function gmCardOwn(zh: string): void {
  if (useGm.getState().cards.own[zh]) return;
  useGm.getState().cardOwn(zh);
  gmSetCheck();
}

/* ===== combo trong luyện tập ===== */
export let gmCombo = 0;
export const gmComboNow = (): number => gmCombo;

export function gmComboHit(ok: boolean, _box?: HTMLElement | null, n?: number | string, qi?: number): void {
  if (ok) {
    gmCombo++;
    sfx(gmCombo >= 3 ? "combo" : "ok");
    if (gmCombo >= 3) usePlayer.getState().award(`gt:combo:${n}:${qi}`, 1, `combo x${gmCombo}`);
  } else {
    gmCombo = 0;
    sfx("bad");
  }
  // `.gm-combo` badge rendered by the GT quiz UI (Phase 7)
  const b = document.querySelector<HTMLElement>('[role="dialog"] .gm-combo') || document.querySelector<HTMLElement>(".gm-combo");
  if (b) {
    b.textContent = gmCombo >= 2 ? `🔥 Combo x${gmCombo}` : "Combo: trả lời đúng liên tiếp để nhân thưởng";
    b.classList.toggle("hot", gmCombo >= 2);
    if (gmCombo >= 2) gmPop(b);
  }
}

/** gt-core `gtUnlocked` via hook; falls back to the same formula
 *  (stars via `gtStars` hook + our own gate check) until it is registered. */
export function gtUnlockedOf(i: number): boolean {
  const viaHook = callHook<boolean>("gtUnlocked", i);
  if (viaHook !== undefined) return viaHook;
  return gtUnlockRule(i, {
    has: (j) => !!GT_LESSONS[j],
    paid: permActive,
    stars: (j) => callHook<number>("gtStars", j) ?? 0,
    gateBlocks: (j) => !!gmGateOf(j) && !gmGatePassed(j),
  });
}

/* ===== thử thách 60 giây — word pool ===== */
export function gmPool(): Word[] {
  const ws: Word[] = [];
  Object.keys(GT_LESSONS)
    .map(Number)
    .filter((n) => gtUnlockedOf(n))
    .forEach((n) =>
      GT_LESSONS[n].words.forEach((w) => {
        if (!ws.some((x) => x[0] === w[0])) ws.push(w);
      }),
    );
  return ws;
}
