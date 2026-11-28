/** DOM helpers for the avatar sprite: shadow, name pill, hints, emote bubble, accessories. */
import type { PlayerState } from "@/types/player";
import { callHook } from "@/services/hooks";

export function shadowStyle(el: HTMLDivElement, rx: number, ry: number): void {
  el.style.width = `${rx * 2}px`;
  el.style.height = `${ry * 2}px`;
  el.style.left = `${-rx}px`;
  el.style.top = `${11 - ry}px`;
}

export function pillSet(el: HTMLDivElement, text: string, bg: string, fg: string, top: number, L: { pill: string; pillBg: string }): void {
  const key = text;
  if (L.pill !== key) {
    el.textContent = text;
    el.style.background = bg;
    el.style.color = fg;
    L.pill = key;
    L.pillBg = bg;
  }
  el.style.display = "block";
  el.style.top = `${top}px`;
}

export function hintSet(el: HTMLDivElement, text: string, bg: string, fg: string, top: number): void {
  if (!text) {
    el.style.display = "none";
    return;
  }
  if (el.textContent !== text) el.textContent = text;
  el.style.background = bg;
  el.style.color = fg;
  el.style.display = "block";
  el.style.top = `${top}px`;
}

export function emoBub(emoEl: HTMLDivElement, bubEl: HTMLDivElement, o: PlayerState, now: number, hy: number): void {
  let top = hy;
  if (o.emoUntil > now && o.emo) {
    if (emoEl.textContent !== o.emo) emoEl.textContent = o.emo;
    emoEl.style.display = "block";
    emoEl.style.top = `${top - 6}px`;
    top -= 26;
  } else emoEl.style.display = "none";
  if (o.bubbleUntil > now && o.bubble) {
    if (bubEl.textContent !== o.bubble) bubEl.textContent = o.bubble;
    bubEl.style.display = "block";
    bubEl.style.top = `${top - 4}px`;
  } else bubEl.style.display = "none";
}

/** Accessories canvas — delegated to the gm module via hook when ported. */
export function accDraw(
  cv: HTMLCanvasElement | null,
  o: PlayerState,
  isMe: boolean,
  now: number,
  x: number,
  eyeY: number,
  petY: number,
  back: boolean,
  k: number,
): void {
  if (!cv) return;
  const ctx = cv.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, cv.width, cv.height);
  // canvas covers world rect (x-40, y-70, 80, 80) at 2x
  ctx.setTransform(2, 0, 0, 2, -(x - 40) * 2, -(o.y - 70) * 2);
  callHook("gmDrawAc", ctx, o, isMe, now, x, eyeY, petY, back, k);
}
