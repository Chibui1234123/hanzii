/** Zones and doors: auto-enter rule, "Vào" button / E key, what each zone opens (spec §3). */
import { me, keys, setTarget, target } from "../state";
import { ENTER, BUILD, BOOTHS, CLASS_DOORS, ARC_SPOTS, blocked } from "@/game/world/geometry";
import { type SceneZone } from "@/game/scenes/geometry-rooms";
import { usePresence } from "@/stores/presence";
import { useUi } from "@/stores/ui";
import { callHook } from "@/services/hooks";
import { classAction, enterClass } from "./classroom";
import { enterPron, pronAction } from "./pron";
import { enterRoomScene, roomAction } from "./rooms";

export const AUTO_ENTER = new Set([
  "lop1", "lop2", "lop3", "am", "thu", "tuvan", "cd", "g1", "g2", "g3", "g4", "g5", "quay",
]); // g6 (Đập chữ) opens only with the button / E (spec §3)

/* Auto-enter / auto-leave bookkeeping (nav.js globals). */
export const navState = {
  autoSkip: "",
  autoFired: false,
  zoneT: 0,
  outT: 0,
  outSkip: false,
  cz: null as SceneZone | null,
  pz: null as SceneZone | null,
  rz: null as SceneZone | null,
  campusPos: null as { x: number; y: number } | null,
};

/** người chơi đang chủ động đi về phía đó */
export function pushing(dir: string): boolean {
  if (keys.has(dir)) return true;
  if (!target) return false;
  return dir === "u" ? target.y < me.y - 2 : dir === "d" ? target.y > me.y + 2 : dir === "l" ? target.x < me.x - 2 : target.x > me.x + 2;
}

export function outReady(skip: boolean): boolean {
  return !skip && !useUi.getState().room.open && ((me.d === 0 && pushing("d")) || (me.d === 1 && pushing("l")));
}

export function classCount(lv: number): number {
  let n = 0;
  usePresence.getState().others.forEach((o) => {
    if (o.sc === 1 && o.cl === lv) n++;
  });
  return n;
}

export function enterText(z: string): string {
  if (z === "am") {
    let n = 0;
    usePresence.getState().others.forEach((o) => {
      if (o.sc === 2) n++;
    });
    return ENTER.am + (n ? ` (${n} người đang luyện)` : "");
  }
  const m = /^lop(\d)$/.exec(z);
  if (!m) return ENTER[z];
  const n = classCount(+m[1]);
  return ENTER[z] + (n ? ` (${n} người đang học)` : "");
}

export function doorPt(z: string): { x: number; y: number } | null {
  const m = /^lop(\d)$/.exec(z);
  if (m) {
    const dr = CLASS_DOORS[+m[1] - 1];
    return dr ? { x: dr.x, y: BUILD[0].dy + 7 } : null;
  }
  const b = BUILD.find((q) => q.id === z);
  if (b) return { x: b.dx, y: b.dy + 7 };
  const g = BOOTHS.find((q) => q.id === z);
  if (g) return { x: g.fx, y: g.fy - 10 };
  const p = ARC_SPOTS.find((q) => q.id === z);
  return p ? { x: p.x, y: p.y - 14 } : null;
}

export function atDoor(z: string): boolean {
  const d = doorPt(z);
  if (!d) return true;
  return Math.abs(me.x - d.x) < 30 && me.y <= d.y + 12 && blocked(me.x, me.y - 6);
}

/** Nút "Vào…" / phím E */
export function enterClick(): void {
  const zoneNow = useUi.getState().zone;
  if (me.sc === 0 && AUTO_ENTER.has(zoneNow) && !atDoor(zoneNow)) {
    const d = doorPt(zoneNow);
    if (d) setTarget({ x: d.x, y: d.y - 20 });
    return;
  }
  doEnter();
}

export function doEnter(): void {
  const zoneNow = useUi.getState().zone;
  if (me.sc === 0 && callHook("soonLocked", zoneNow)) return callHook("openSoon", zoneNow) as void;
  if (me.sc === 0 && callHook("nvLocked", zoneNow)) {
    useUi.getState().toast(String(callHook("nvLockMsg", zoneNow) || ""));
    return;
  }
  if (me.sc === 1) return classAction();
  if (me.sc === 2) return pronAction();
  if (me.sc >= 3) return roomAction();
  if (zoneNow === "thu" || zoneNow === "tuvan" || zoneNow === "cd") return enterRoomScene(zoneNow);
  if (zoneNow === "am") return enterPron();
  if (/^g\d$/.test(zoneNow) || zoneNow === "quay") return callHook("openGame", zoneNow) as void;
  if (zoneNow === "vang" || zoneNow === "vinh") return callHook("openBoard") as void;
  const m = /^lop(\d)$/.exec(zoneNow);
  if (m) return enterClass(+m[1]);
  if (zoneNow === "ai") callHook("openAI");
  else if (zoneNow === "ho") callHook("openLotus");
  else if (ENTER[zoneNow]) callHook("openRoom", zoneNow);
}
