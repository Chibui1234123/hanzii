/** Class rooms: enter/leave, seats, board, Thầy Vương (spec §7.1). */
import { me, keys, setTarget, setZoneNow } from "../state";
import { BUILD, CLASS_DOORS, GT_ONLY, FLR } from "@/game/world/geometry";
import { SEATS, BOARD, DOOR, NPC_CLASS, type SceneZone } from "@/game/scenes/geometry-rooms";
import { usePlayer } from "@/stores/player";
import { useUi } from "@/stores/ui";
import { callHook } from "@/services/hooks";
import { sendMove } from "@/services/presence/runtime";
import { getCurLevel, setCurLevel, levelDay } from "@/lib/curriculum";
import { navState } from "./core";
import { gtClassName, takenSeats } from "./helpers";

/* ---------- Lớp học ---------- */
export function enterClass(lv: number): void {
  navState.outSkip = true;
  lv = [1, 2, 3].includes(lv) ? lv : getCurLevel();
  me.cl = lv;
  setCurLevel(lv);
  usePlayer.getState().bump((S) => {
    if (!S.classes.includes(String(lv))) S.classes.push(String(lv));
  });
  navState.campusPos = { x: me.x, y: me.y };
  me.sc = 1;
  me.seat = -1;
  me.x = DOOR.x + DOOR.w / 2 + 30 + Math.random() * 56 - 28;
  me.y = 560 + Math.random() * 24 - 12;
  me.d = 3;
  me.m = 0;
  setTarget(null);
  keys.clear();
  navState.cz = { k: "_" };
  levelDay(lv, true);
  me.fl = FLR.lop;
  usePlayer.getState().setMe({}); // bump meSeq → React re-reads scene
  sendMove(true);
  if (GT_ONLY) {
    useUi.getState().toast(`Đã vào lớp ${gtClassName(lv)}. Bấm vào bảng hoặc nút “Học tiếp” để bắt đầu.`);
  } else {
    setTimeout(() => {
      if (me.sc === 1 && !useUi.getState().room.open) callHook("askFloor", "lop");
    }, 350);
  }
}

export function leaveClass(): void {
  navState.autoSkip = "lop" + me.cl;
  const b = BUILD[0];
  const dr = CLASS_DOORS.find((d) => d.lv === me.cl) || { x: b.dx };
  me.sc = 0;
  me.seat = -1;
  me.cl = 0;
  me.x = dr.x;
  me.y = b.dy + 34;
  me.d = 0;
  setZoneNow("");
  useUi.getState().setZone("");
  setTarget(null);
  usePlayer.getState().setMe({});
  sendMove(true);
}

export function classZone(): SceneZone | null {
  const x = me.x,
    y = me.y;
  if (me.seat >= 0) return { k: "stand", label: "Đứng dậy" };
  if (Math.hypot(x - (DOOR.x + DOOR.w / 2), y - 600) < 46) return { k: "out", label: "Ra ngoài" };
  if (FLR.lop === "gt") {
    const gz = callHook<SceneZone | null>("gtClassZone", x, y);
    if (gz) return gz;
  }
  if (Math.hypot(x - NPC_CLASS.x, y - NPC_CLASS.y) < 72) return { k: "ai", label: "Hỏi Thầy Vương" };
  const tk = takenSeats();
  for (let i = 0; i < SEATS.length; i++) {
    const p = SEATS[i];
    if (!tk.has(i) && Math.hypot(x - p.x, y - (p.y + 18)) < 38) return { k: "sit", seat: i, label: "Ngồi vào bàn" };
  }
  if (x > 730 && y > 190 && y < 490) return { k: "drive", label: "Mở tủ tài liệu" };
  if (y < 262 && x > BOARD.x && x < BOARD.x + BOARD.w)
    return { k: "board", label: FLR.lop === "gt" ? "Bảng lớn: từ mới, hội thoại" : "Xem bài trên bảng" };
  return null;
}

export function classAction(z?: SceneZone): void {
  z = z || navState.cz || undefined;
  if (!z) return;
  if (FLR.lop === "gt" && callHook<boolean>("gtClassAct", z)) return;
  if (z.k === "stand") {
    const p = SEATS[me.seat];
    me.seat = -1;
    me.x = p.x;
    me.y = p.y + 44;
    me.d = 0;
    sendMove(true);
  } else if (z.k === "sit") {
    me.seat = z.seat!;
    me.d = 3;
    me.sitT = performance.now();
    setTarget(null);
    keys.clear();
    sendMove(true);
    setTimeout(() => {
      if (me.sc === 1 && me.seat >= 0 && !useUi.getState().room.open) callHook("openLesson");
    }, 650);
  } else if (z.k === "out") leaveClass();
  else if (z.k === "ai") callHook("openAI");
  else if (z.k === "board") callHook("openLesson");
  else if (z.k === "drive") callHook("driveOrLibrary");
}

export function classClick(x: number, y: number): void {
  if (x >= BOARD.x - 12 && x <= BOARD.x + BOARD.w + 12 && y >= BOARD.y - 12 && y <= BOARD.y + BOARD.h + 20)
    return callHook("openLesson") as void;
  if (Math.hypot(x - NPC_CLASS.x, y - (NPC_CLASS.y - 14)) < 26) return callHook("openAI") as void;
  const tk = takenSeats();
  for (let i = 0; i < SEATS.length; i++) {
    const p = SEATS[i];
    if (!tk.has(i) && Math.hypot(x - p.x, y - (p.y + 18)) < 38) {
      setTarget({ x: p.x, y: p.y + 34 });
      return;
    }
  }
  setTarget({ x, y });
}
