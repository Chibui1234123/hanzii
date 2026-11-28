/** Library, admissions office and activity house rooms (spec §9–11). */
import { me, keys, setTarget, setZoneNow } from "../state";
import { BUILD, GT_ONLY, FLR } from "@/game/world/geometry";
import { DOOR, RS, RID, LSHELF, LTABLE, MAI, CCH, CDT, CDNB, FB_EASEL, type SceneZone } from "@/game/scenes/geometry-rooms";
import { usePlayer } from "@/stores/player";
import { useUi } from "@/stores/ui";
import { callHook } from "@/services/hooks";
import { sendMove } from "@/services/presence/runtime";
import { navState } from "./core";
import { gtClassName } from "./helpers";

/* ---------- Phòng chung ---------- */
export function enterRoomScene(id: string): void {
  navState.campusPos = { x: me.x, y: me.y };
  me.sc = RS[id].sc as 0 | 1 | 2 | 3 | 4 | 5;
  me.cl = 0;
  me.seat = -1;
  me.x = DOOR.x + DOOR.w / 2 + 40 + Math.random() * 56 - 28;
  me.y = 520 + Math.random() * 24 - 12;
  me.d = 3;
  me.m = 0;
  setTarget(null);
  keys.clear();
  navState.rz = { k: "_" };
  navState.outSkip = true;
  if (id === "thu") {
    me.fl = FLR.thu;
    usePlayer.getState().setMe({});
    sendMove(true);
    if (GT_ONLY) {
      useUi
        .getState()
        .toast(
          callHook<string>("thuToast") ||
            "Đã vào thư viện. Kệ: Từ của tôi – Giáo trình – Tài liệu. Bàn đọc là các trò ôn 1–2 phút.",
        );
    } else {
      setTimeout(() => {
        if (me.sc === 3 && !useUi.getState().room.open) callHook("askFloor", "thu");
      }, 350);
    }
    return;
  }
  usePlayer.getState().setMe({});
  sendMove(true);
  useUi
    .getState()
    .toast(
      id === "cd"
        ? "Đã vào Nhà sinh hoạt. Ngồi vào bàn để chơi với nhóm (nhập mã nhóm) hoặc chơi tự do, rồi chọn trò: Đố nhanh, Ghép cặp tốc độ, Nghe đoán thanh."
        : "Đã vào văn phòng tuyển sinh. Ngồi vào ghế trước quầy hoặc lại gần cô Mai để được tư vấn.",
    );
}

export function leaveRoomScene(): void {
  const id = RID[me.sc] || "thu";
  const b = BUILD.find((x) => x.id === id)!;
  navState.autoSkip = id;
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

export function roomZone(): SceneZone | null {
  const x = me.x,
    y = me.y;
  if (Math.hypot(x - (DOOR.x + DOOR.w / 2), y - 600) < 46) return { k: "out", label: "Ra ngoài" };
  if (me.sc === 5) {
    for (let i = 0; i < CDT.length; i++) {
      const t = CDT[i];
      if (((x - t.x) / 80) ** 2 + ((y - t.y) / 62) ** 2 < 1) {
        const label = callHook<string>("cdTableLabel", i) || "Ngồi vào bàn";
        return { k: "cdq", i, label };
      }
    }
    if (x > CDNB.x - 20 && x < CDNB.x + CDNB.w + 20 && y < 260) return { k: "cdnb", label: "Lập nhóm mới" };
    if (Math.hypot(x - FB_EASEL.x, y - (FB_EASEL.y + 30)) < 55) return { k: "fbe", label: "Nhắn NowHanzi" };
    return null;
  }
  if (me.sc === 3) {
    if (!GT_ONLY && x > 770 && y > 520)
      return { k: "stair", label: FLR.thu === "gt" ? "Xuống tầng 1 – HSK" : "Lên tầng 2 – Giao tiếp" };
    if (FLR.thu === "gt")
      for (let i = 0; i < LTABLE.length; i++) {
        const t = LTABLE[i];
        const label = callHook<string>("libTableLabel", i);
        if (label && Math.abs(x - t.x) < 120 && y > t.y - 60 && y < t.y + 70) return { k: "ltab", i, label };
      }
    for (let i = 0; i < LSHELF.length; i++) {
      const s = LSHELF[i];
      if (x > s.x - 10 && x < s.x + 210 && y < 280)
        return {
          k: "lib",
          lv: i + 1,
          label:
            FLR.thu === "gt"
              ? callHook<string>("libShelfLabel", i) || "Giáo trình " + gtClassName(i + 1)
              : "Tài liệu HSK " + (i + 1),
        };
    }
  } else {
    for (let i = 0; i < CCH.length; i++)
      if (Math.hypot(x - CCH[i].x, y - CCH[i].y) < 24) return { k: "sitc", i, label: "Ngồi tư vấn" };
    if (Math.hypot(x - MAI.x, y - MAI.y) < 78) return { k: "mai", label: "Nói chuyện với cô Mai" };
  }
  return null;
}

export function roomAction(z?: SceneZone): void {
  z = z || navState.rz || undefined;
  if (!z) return;
  if (z.k === "out") leaveRoomScene();
  else if (z.k === "cdt") callHook("cdOpenTable", z.i);
  else if (z.k === "cdq") callHook("cdSit", z.i);
  else if (z.k === "cdnb") callHook("cdBoard");
  else if (z.k === "fbe") callHook("fbOpen", "nha-sinh-hoat");
  else if (z.k === "stair") callHook("askFloor", "thu");
  else if (z.k === "ltab") callHook("libTable", z.i);
  else if (z.k === "lib") {
    if (FLR.thu === "gt" && callHook<boolean>("openLibShelf", (z.lv || 1) - 1)) return;
    if (FLR.thu === "gt" && callHook<boolean>("openGTLib", z.lv || 1)) return;
    callHook("openRoomLib", z.lv || 0);
  } else if (z.k === "mai") callHook("openRoom", "tuvan");
  else if (z.k === "sitc") {
    me.rsit = z.i;
    me.sitT = performance.now();
    keys.clear();
    setTarget(null);
    me.d = 3;
    setTimeout(() => {
      if (me.rsit === z.i && me.sc === 4 && !useUi.getState().room.open) callHook("openRoom", "tuvan");
    }, 650);
  }
}
