/** Khu vui chơi (spec §13): opens a booth lobby or the lucky wheel. */
import { useUi } from "@/stores/ui";
import { keys, setTarget } from "@/game/engine/state";
import { preloadTexts } from "@/services/tts";
import { ARC, arcPool, isArc } from "./data";
import { ArcDialog } from "./ArcDialog";
import { me } from "@/game/engine/state";
import { registerHook } from "@/services/hooks";
import { drawArcade } from "./draw";

registerHook("drawArcade", (ctx) => drawArcade(ctx as CanvasRenderingContext2D));

export { ARC, isArc };

/** Open a booth (g1–g6) or the wheel ("quay"). Returns false for unknown ids. */
export function openArc(id: string): boolean {
  if (id !== "quay" && !isArc(id)) return false;
  keys.clear();
  setTarget(null);
  // spec §19: opening a booth preloads its word pool and the 一二三开始 countdown
  void preloadTexts([...arcPool(me.cl || 1).map((w) => w[0]), "一", "二", "三", "开始"]);
  const A = id === "quay" ? null : ARC[id];
  useUi.getState().openRoom({
    mark: A ? A.mark : "福",
    title: A ? `${A.name} ${A.zh}` : "Vòng quay may mắn",
    sub: A ? "Khu vui chơi – 60 giây, thách đấu, luyện tập" : "Mỗi ngày 1 lượt miễn phí, hoặc đổi 5 vé lấy 1 lượt",
    body: <ArcDialog id={id as never} />,
    variant: "default",
  });
  return true;
}
