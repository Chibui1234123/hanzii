/**
 * Feature hook wiring — registers dialog openers so engine/navigation code
 * can stay feature-free (replaces ui.js/nav.js globals).
 */
import type { ReactNode } from "react";
import { registerHook, callHook, hasHook } from "@/services/hooks";
import { useUi } from "@/stores/ui";
import { me, keys, setTarget } from "@/game/engine/state";
import { FLR } from "@/game/world/geometry";
import { getCurLevel } from "@/lib/curriculum";
import { usePlayer } from "@/stores/player";
import { dstr } from "@/lib/helpers";
import { campusActive } from "@/services/entitlement";
import { PER_DAY } from "@/lib/curriculum";
import "@/features/pron"; // registers callHook("openPron") — pron.js Phòng phát âm
import "@/features/gt/preload"; // preloads recorded voice for the open lesson (spec §19)
import "@/features/prize/reminder"; // daily prize reminder toast (spec §16)
import "@/services/sync/watch"; // load progress saved on another device when the tab comes back
import { LessonList } from "./lesson/LessonList";
import { openArc } from "./arcade";
import { Board } from "./board/Board";
import { Progress } from "./progress/Progress";
import { Lotus } from "./lotus/Lotus";
import { TeacherChat } from "./ai/TeacherChat";
import { Admissions } from "./admissions/Admissions";
import { GameDialog } from "./games/Games";
import { GAMES } from "@/data/games-data";
import "./pron-trainer"; // scene-pron.js trainer: registers "openTrainer"/"openPronLevel" at import
import { openBm, registerBmHooks } from "./bm";
import { registerMissionHooks } from "./missions";
import "./gm";
import "./td"; // td.js thách đấu: registers tdPanel/tdProg/tdActive/tdDone/tdAbsorb at import
import { registerGtLibraryHooks } from "./gt/library";
import { registerGtCoreHooks } from "./gt/core";
import { registerGtSceneHooks } from "./gt/scene";
import { AdminPanel } from "./admin/AdminPanel";
import { registerDuoHooks } from "./duo";

let registered = false;

function open(mark: string, title: string, sub: string, body: ReactNode, variant?: "wb" | "duo" | "admin"): void {
  keys.clear();
  setTarget(null);
  useUi.getState().openRoom({ mark, title, sub, body, variant: variant ?? "default" });
}

export function registerFeatureHooks(): void {
  if (registered) return;
  registered = true;
  registerBmHooks();
  registerMissionHooks();
  registerGtCoreHooks();
  (window as unknown as { __hook?: unknown }).__hook = (n: string, ...a: unknown[]) => callHook(n, ...a);
  registerGtLibraryHooks();
  registerGtSceneHooks();
  registerDuoHooks();

  // bm.js `_openLessonList` — the original word-list dialog, no classroom routing.
  const openList = () => {
    const paid = campusActive();
    open("课", "Bài học hôm nay", paid ? "Thẻ học viên: học bao nhiêu từ tuỳ bạn" : `Bản miễn phí: ${PER_DAY} từ mới mỗi ngày`, <LessonList />);
  };
  registerHook("openLessonList", openList);

  registerHook("openLesson", () => {
    // bm.js openLesson override: inside the classroom the board/seat opens
    // the GT class sheet on the Giao tiếp floor, else the 6-step bài mới.
    if (me.sc === 1) {
      const lv = me.cl || getCurLevel();
      if (FLR.lop === "gt" && hasHook("openGTClass")) return void callHook("openGTClass", lv);
      return void openBm(lv);
    }
    openList();
  });

  registerHook("openAdmin", () => {
    open("管", "Quản trị", "Thống kê, học viên, thanh toán, giải tuần", <AdminPanel />, "admin");
  });

  registerHook("openBoard", (tab?: unknown) => {
    open("🏆", "Bảng thành tích", "Huy hiệu, chuỗi ngày học và xếp hạng", <Board tab={tab as string | undefined} />);
  });

  registerHook("openProgress", () => {
    open("进", "Tiến độ học", "Theo lộ trình NowHanzi, chưa phải điểm thi HSK", <Progress />);
  });

  registerHook("openLotus", () => {
    open("荷", "Hồ sen 荷塘", "Hai câu trong “荷塘月色” của Chu Tự Thanh (1927)", <Lotus />);
    usePlayer.getState().award(`lotus:${dstr()}`, 2, "đọc bia hồ sen"); // spec §12.2
  });

  registerHook("openAI", () => {
    open("师", "Thầy Vương", "Chọn điều con muốn hỏi thầy", <TeacherChat />);
  });

  registerHook("openGame", (id?: unknown) => {
    if (openArc(String(id))) return; // g1–g6 + quay: lobby with 60 s / thách đấu / luyện (spec §13)
    const G = GAMES[String(id)];
    if (!G) return;
    open(G.mark, G.name, G.sub, <GameDialog id={String(id)} />);
  });

  registerHook("openRoom", (id?: unknown) => {
    const rid = String(id);
    if (rid === "lop") {
      useUi.getState().closeRoom();
      const paid = campusActive();
      open("课", "Bài học hôm nay", paid ? "Thẻ học viên: học bao nhiêu từ tuỳ bạn" : `Bản miễn phí: ${PER_DAY} từ mới mỗi ngày`, <LessonList />);
      return;
    }
    if (rid === "thu") {
      callHook("openLibShelf", 1); // GT library "Giáo trình" shelf (spec §9.1)
      return;
    }
    if (rid === "am") {
      callHook("openPron");
      return;
    }
    if (rid === "tuvan") {
      open("师", "Văn phòng tuyển sinh", "Chọn cách học và mở khoá", <Admissions />);
    }
  });

  // spec §9: only the Giao tiếp library exists; the old HSK library is gone
  registerHook("openRoomLib", () => callHook("openLibShelf", 1));
  registerHook("driveOrLibrary", () => callHook("openLibShelf", 1));
}
