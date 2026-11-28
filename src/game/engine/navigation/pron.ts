/** Pronunciation room: enter/leave, practice spots, roleplay desk (spec §8). */
import { me, keys, setTarget, setZoneNow } from "../state";
import { BUILD, GT_ONLY } from "@/game/world/geometry";
import { DOOR, PBOOTH, RPT, type SceneZone } from "@/game/scenes/geometry-rooms";
import { usePlayer } from "@/stores/player";
import { useUi } from "@/stores/ui";
import { callHook } from "@/services/hooks";
import { sendMove } from "@/services/presence/runtime";
import { navState } from "./core";
import { lvName } from "./helpers";

/* ---------- Phòng phát âm ---------- */
export function enterPron(): void {
  navState.outSkip = true;
  me.sc = 2;
  me.cl = 0;
  me.seat = -1;
  me.x = DOOR.x + DOOR.w / 2 + 30 + Math.random() * 56 - 28;
  me.y = 560 + Math.random() * 24 - 12;
  me.d = 3;
  me.m = 0;
  setTarget(null);
  keys.clear();
  navState.pz = { k: "_" };
  usePlayer.getState().setMe({});
  sendMove(true);
  useUi
    .getState()
    .toast(
      GT_ONLY
        ? "Đã vào phòng phát âm. Đi tới khu Nhập môn 1 để luyện từ của các bài Giao tiếp."
        : "Đã vào phòng phát âm. Đi tới khu HSK 1, 2 hoặc 3 để luyện.",
    );
}

export function leavePron(): void {
  navState.autoSkip = "am";
  const b = BUILD.find((x) => x.id === "am")!;
  me.sc = 0;
  me.seat = -1;
  me.cl = 0;
  me.x = b.dx;
  me.y = b.dy + 34;
  me.d = 0;
  setZoneNow("");
  useUi.getState().setZone("");
  setTarget(null);
  usePlayer.getState().setMe({});
  sendMove(true);
}

export function pronZone(): SceneZone | null {
  const x = me.x,
    y = me.y;
  if (Math.abs(x - RPT.x) < 125 && y > RPT.y - 52 && y < RPT.y + 72) return { k: "rp", label: "Hoàn thành hội thoại" };
  if (Math.hypot(x - (DOOR.x + DOOR.w / 2), y - 600) < 46) return { k: "out", label: "Ra ngoài" };
  for (const b of PBOOTH)
    if (((x - b.x) / 118) ** 2 + ((y - 330) / 80) ** 2 < 1 || (Math.abs(x - b.x) < 90 && y < 290))
      return { k: "lv", lv: b.lv, label: "Luyện phát âm " + lvName(b.lv) };
  return null;
}

export function pronAction(z?: SceneZone): void {
  z = z || navState.pz || undefined;
  if (!z) return;
  if (z.k === "out") leavePron();
  else if (z.k === "lv") callHook("openTrainer", "level", z.lv);
  else if (z.k === "mirror") callHook("openTrainer", "mirror");
  else if (z.k === "rp") callHook("openRoleplay");
}

export function pronClick(x: number, y: number): void {
  for (const b of PBOOTH)
    if (Math.abs(x - b.x) < 62 && y > 44 && y < 240) {
      setTarget({ x: b.x, y: 300 });
      return;
    }
  setTarget({ x, y });
}
