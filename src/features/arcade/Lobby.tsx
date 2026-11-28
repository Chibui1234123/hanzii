/**
 * Booth lobby (spec §13.1): big symbol, 3 tiles (my best / week record /
 * tickets), one-line rules, class picker (only if ≥ 2 classes have lessons),
 * "Chơi 60 giây", "⚔ Thách đấu" + "Luyện không tính giờ" (g1–g4), ticket line.
 */
import { callHook } from "@/services/hooks";
import type { HvDoc } from "@/features/social/community/types";
import { GT_CLASS } from "@/game/world/geometry";
import { ARC, arcClasses, type ArcId } from "./data";
import { bests, freeSpinsLeft, tickets, weekHolder } from "./store";

interface Props {
  id: ArcId;
  cl: number;
  setCl(c: number): void;
  onPlay(): void;
  onPractice(): void;
  onWheel(): void;
}

export function Lobby({ id, cl, setCl, onPlay, onPractice, onWheel }: Props) {
  const A = ARC[id];
  const h = weekHolder(id, callHook<HvDoc[]>("commDocs") || []);
  const classes = arcClasses();
  const tiles: [string, string][] = [
    ["Kỷ lục của bạn", String(bests()[id] || 0)],
    ["Kỷ lục tuần", h ? `${h.name} – ${h.s}` : "Chưa có ai"],
    ["Vé đang có", String(tickets())],
  ];
  return (
    <div className="space-y-3 text-white">
      <div className="flex items-center gap-3">
        <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-[#EA0000] font-['Noto_Serif_SC',serif] text-[36px]">{A.mark}</span>
        <p className="text-[14px] text-white/85">{A.rule}</p>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {tiles.map(([k, v]) => (
          <div key={k} className="min-w-0 rounded-xl bg-white/10 p-2 text-center">
            <small className="block text-[11px] text-white/70">{k}</small>
            <b className="block truncate text-[15px]">{v}</b>
          </div>
        ))}
      </div>
      {classes.length >= 2 && (
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Chọn lớp">
          {classes.map((c) => (
            <button key={c} type="button" role="radio" aria-checked={c === cl} onClick={() => setCl(c)} className={`rounded-full px-3 py-1 text-[13px] font-semibold ${c === cl ? "bg-white text-[#050349]" : "bg-white/10"}`}>
              {GT_CLASS[c].name}
            </button>
          ))}
        </div>
      )}
      <button type="button" onClick={onPlay} className="min-h-[56px] w-full rounded-2xl bg-[#EA0000] text-[17px] font-extrabold shadow-[0_4px_0_#A61E22]">
        Chơi 60 giây <small className="block text-[12px] font-semibold text-white/85">3 mạng, đúng liên tiếp nhân điểm</small>
      </button>
      {A.full && (
        <div className="flex gap-2">
          <button type="button" onClick={() => callHook("tdPanel", id, cl)} className="min-h-[46px] flex-1 rounded-xl bg-[#E2B14A] font-bold text-[#050349]">
            ⚔ Thách đấu
          </button>
          <button type="button" onClick={onPractice} className="min-h-[46px] flex-1 rounded-xl border-2 border-white/30 font-bold">
            Luyện không tính giờ
          </button>
        </div>
      )}
      <p className="text-[12.5px] text-white/75">
        Mỗi 50 điểm được 1 vé. 5 vé đổi 1 lượt Vòng quay may mắn, hôm nay còn {freeSpinsLeft()} lượt miễn phí.{" "}
        <button type="button" onClick={onWheel} className="font-bold text-[#FFE7A8] underline">
          Đến vòng quay →
        </button>
      </p>
    </div>
  );
}
