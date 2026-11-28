/** NPC avatars (Thầy Vương, cô Mai) and the player's level-up check. */
import type { PlayerState } from "@/types/player";
import { emitHook } from "@/services/hooks";
import { teacherSvgUri, AV_REWARDS } from "./avatar-svg";
import { MAI_IMG } from "./avatar-art";
import { emoBub, hintSet, pillSet, shadowStyle } from "./avatar-dom";

export interface NpcRefs {
  shadow: HTMLDivElement;
  img: HTMLImageElement;
  spr: HTMLDivElement;
  pill: HTMLDivElement;
  hint: HTMLDivElement;
  emo: HTMLDivElement;
  bub: HTMLDivElement;
}

type Last = { src: string; pill: string; emo: string; bub: string; pillBg: string };

const MAI_URI = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(MAI_IMG!);

export function drawTeacher(R: NpcRefs, o: PlayerState, now: number, L: Last): void {
  const bow = o.bowUntil > now ? Math.sin((1 - (o.bowUntil - now) / 1500) * Math.PI) : 0;
  const breathe = Math.sin(now / 700) * 0.02;
  shadowStyle(R.shadow, 13, 4.8);
  const uri = teacherSvgUri(o.d === 3 ? 1 : 0);
  if (L.src !== uri) {
    R.img.src = uri;
    L.src = uri;
  }
  R.spr.style.transform = `translate(0px,12px) rotate(${Math.sin(now / 1400) * 0.02}rad) scale(${1 - breathe * 0.5},${1 + breathe - bow * 0.12})`;
  pillSet(R.pill, o.n || "Thầy Vương", "#E2B14A", "#050349", -28 + bow * 6 - 29, L);
  hintSet(R.hint, o.hint || "", "#fff", "#050349", -28 - 53 + Math.sin(now / 400) * 2);
  emoBub(R.emo, R.bub, o, now, -28 - 42);
}

export function drawMai(R: NpcRefs, now: number, L: Last): void {
  const br = Math.sin(now / 700) * 0.02;
  shadowStyle(R.shadow, 13, 4.8);
  if (L.src !== MAI_URI) {
    R.img.src = MAI_URI;
    L.src = MAI_URI;
  }
  R.spr.style.transform = `translate(0px,12px) rotate(${Math.sin(now / 1300) * 0.025}rad) scale(${1 - br * 0.5},${1 + br})`;
  pillSet(R.pill, "Cô Mai – Tư vấn", "#E2B14A", "#050349", -57 - 29 + 29 - 28, L);
  hintSet(R.hint, "Cần tư vấn? Lại gần cô nhé!", "#fff", "#050349", -81 + Math.sin(now / 400) * 2);
}

let myLv = 0;

/** Fire "levelUp" once when my level goes up (spec §14.3). */
export function trackLevel(lv: number): void {
  if (myLv && lv > myLv) {
    const rewards = AV_REWARDS.filter((a) => a[0] > myLv && a[0] <= lv).map((a) => a[1]);
    const ml = myLv;
    setTimeout(() => emitHook("levelUp", lv, rewards, ml), 0);
  }
  myLv = lv;
}
