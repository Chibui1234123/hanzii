/** End of a 60-second run (spec §13.2): result, 4 lines, ticket hint, buttons. */
import { useEffect } from "react";
import { callHook } from "@/services/hooks";
import type { RunResult } from "./rewards";
import { freeSpinsLeft, tickets } from "./store";
import { ARC_SPIN_COST } from "./rules";

interface Props {
  why: "time" | "lives";
  r: RunResult;
  week: string;
  onAgain(): void;
  onWheel(): void;
  onBack(): void;
}

export function EndScreen({ why, r, week, onAgain, onWheel, onBack }: Props) {
  useEffect(() => {
    if (r.record) callHook("gtConfetti");
  }, [r.record]);
  const canSpin = freeSpinsLeft() > 0 || tickets() >= ARC_SPIN_COST;
  const rows: [string, string][] = [
    ["Trả lời đúng", String(r.correct)],
    ["Chuỗi dài nhất", String(r.best)],
    ["Vé nhận được", `+${r.tix} (đang có ${r.tixNow})`],
    ["Kỷ lục tuần", week],
  ];
  const btn = "min-h-[46px] flex-1 rounded-xl px-3 py-2 font-bold";
  return (
    <div className="space-y-3 text-center text-white">
      <b className="block text-[20px]">{why === "time" ? "Hết giờ!" : "Hết mạng!"}</b>
      <b className="block text-[56px] leading-none text-[#FFE7A8] tabular-nums">{r.score}</b>
      {r.record && <p className="text-[16px] font-extrabold text-[#E2B14A]">Kỷ lục mới!</p>}
      <dl className="mx-auto max-w-xs divide-y divide-white/15 rounded-xl bg-white/10 px-3 text-left text-[14px]">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between py-1.5">
            <dt className="text-white/75">{k}</dt>
            <dd className="font-bold">{v}</dd>
          </div>
        ))}
      </dl>
      {r.score < 50 && <p className="text-[13px] text-white/80">Đạt 50 điểm để nhận vé đổi lượt Vòng quay may mắn.</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onAgain} className={`${btn} bg-[#EA0000]`}>
          Chơi lại
        </button>
        <button type="button" onClick={onWheel} className={`${btn} bg-[#E2B14A] text-[#050349]`}>
          {canSpin ? "Quay thưởng ngay" : "Vòng quay may mắn"}
        </button>
        <button type="button" onClick={onBack} className={`${btn} border-2 border-white/30`}>
          Về gian
        </button>
      </div>
    </div>
  );
}
