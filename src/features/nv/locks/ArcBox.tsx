/** Khu vui chơi lock box: the whole school unlocks it at 10.000 points (spec §6.4). */
import { useEffect, type ReactNode } from "react";
import { callHook } from "@/services/hooks";
import { useUi } from "@/stores/ui";
import { usePlayer } from "@/stores/player";
import { me } from "@/game/engine/state";
import { nhPriceLine } from "@/lib/price";
import { duoStart } from "@/features/duo/engine";
import { gtClassLesson } from "@/features/gt/core/state";
import { openNvRoom } from "../room";
import { useArc, ARC_GOAL, refreshArc, setArcFast } from "./arcade";
import { btnRed } from "./SoonBox";

const fmt = (n: number) => n.toLocaleString("vi-VN");

function ArcBody() {
  const total = useArc((s) => s.total);
  const mine = usePlayer((s) => s.points);
  useEffect(() => {
    setArcFast(true);
    void refreshArc();
    return () => setArcFast(false);
  }, []);
  const pct = Math.min(100, (total / ARC_GOAL) * 100);
  const study = () => {
    useUi.getState().closeRoom();
    duoStart(gtClassLesson(me.cl || 1) || 1, undefined, true);
  };
  return (
    <div className="grid justify-items-center gap-2.5 px-1.5 py-2.5 text-center">
      <div className="text-[44px] leading-none">🎡</div>
      <b className="text-[15px] text-[#050349]">
        Cả trường đã góp {fmt(total)}/{fmt(ARC_GOAL)} điểm
      </b>
      <div className="h-3 w-full max-w-sm overflow-hidden rounded-full bg-[#E4E5F0]" role="progressbar" aria-valuenow={total} aria-valuemax={ARC_GOAL}>
        <i className="block h-full rounded-full bg-gradient-to-r from-[#EA0000] to-[#F59E0B]" style={{ width: `${pct}%` }} />
      </div>
      <p className="m-0 text-[13px] text-[#5B5A7A]">
        Mọi học viên cùng góp điểm khi học bài, làm nhiệm vụ, ôn từ. Đủ {fmt(ARC_GOAL)} điểm là Khu vui chơi mở cho tất cả. Bạn đã góp {fmt(mine)} điểm.
      </p>
      <p className="m-0 text-[13px] font-semibold text-[#A61E22]">{nhPriceLine()}</p>
      <div className="flex flex-wrap justify-center gap-2.5">
        <button type="button" onClick={study} className="rounded-xl bg-[#050349] px-4 py-2 text-[14px] font-bold text-white">
          Đi học để góp điểm
        </button>
        <button type="button" onClick={() => callHook("openBuy")} className={btnRed}>
          Mua thẻ / nhập mã
        </button>
      </div>
      {callHook<ReactNode>("fbLine", "khu-khoa-choi")}
    </div>
  );
}

export function openArcBox(): void {
  openNvRoom("🎡", "Khu vui chơi – cả trường cùng mở khoá", "Mở cho mọi người khi cả trường đạt 10.000 điểm", <ArcBody />);
}
