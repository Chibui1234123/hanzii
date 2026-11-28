/** Gate screen parts (spec §7.7): Thầy Vương with stamina bar, one round, end states. */
import type { RefObject } from "react";
import { avatarSvgUri } from "@/game/entities/avatar-svg";
import { speak } from "@/services/tts";
import { Hz } from "@/features/ui-bits";
import { GT_TITLES, gtLabel } from "@/data/gt-data";
import { gmGateName } from "../../state";
import { HANZI, HP, WIN, type Round } from "./build";

export function Arena({ left, say, win, imgRef }: { left: number; say: { zh: string; vi: string }; win: boolean; imgRef: RefObject<HTMLImageElement | null> }) {
  return (
    <div className="mb-3 flex flex-col items-center gap-3.5 rounded-2xl bg-gradient-to-b from-[#1C1A6B] to-[#050349] p-3 text-[#FFF8EC] sm:flex-row">
      <div className="flex min-w-[130px] flex-col items-center gap-1">
        <img ref={imgRef} alt="Thầy Vương" src={avatarSvgUri(1, 9, 0)} className="h-[84px]" style={win ? { opacity: 0.6, transform: "rotate(-8deg)" } : undefined} />
        <b>Thầy Vương 王老师</b>
        <div className="h-2.5 w-[120px] overflow-hidden rounded-[9px] bg-white/20">
          <i className="block h-full bg-[#EA0000] transition-[width] duration-300" style={{ width: `${(left / HP) * 100}%` }} />
        </div>
        <small className="text-[12px] opacity-80">
          Sức bền {left}/{HP} – hạ còn {HP - WIN} là thắng
        </small>
      </div>
      <div className="flex flex-1 flex-col gap-0.5 self-stretch rounded-[14px] bg-[#FFF8EC] px-3.5 py-2.5 text-[#050349] sm:self-auto">
        <span className="font-['Noto_Serif_SC',serif] text-[22px]">{say.zh}</span>
        <small className="text-[#5B6782]">{say.vi}</small>
      </div>
    </div>
  );
}

export function RoundView({ k, round, picked, onPick }: { k: number; round: Round; picked: string | null; onPick: (o: string) => void }) {
  const it = round.it;
  return (
    <>
      <p className="my-1 mb-3 text-[13.5px] text-[#5B5A7A]">Hiệp {k + 1}/10</p>
      {it.t === "w" && (
        <div className="my-1 mb-4 text-center">
          <span className="block font-['Noto_Serif_SC',serif] text-[54px] leading-[1.2] text-[#EA0000]">{it.w[0]}</span>
          <span className="text-[14px] text-[#5B5A7A]">{it.w[1]}</span>
        </div>
      )}
      {it.t === "q" && <p className="my-1 mb-3 text-[16px] font-bold">{it.x[0]}</p>}
      {it.t === "l" && (
        <div className="my-1 mb-4 text-center">
          <button type="button" onClick={() => speak(it.w[0])} className="rounded-xl bg-[#050349] px-5 py-2.5 text-[14px] font-bold text-white">
            🔊 Nghe câu này
          </button>
        </div>
      )}
      <div className="grid grid-cols-2 gap-2.5">
        {round.opts.map((o) => {
          const cls =
            picked === null
              ? "border-[#E4E5F0] hover:bg-black/5"
              : o === round.right
                ? "border-[#3BB273] bg-[#E3F5E9] text-[#14532D]"
                : picked === o
                  ? "border-[#EA0000] bg-[#FDE8E8] text-[#7F1D1D]"
                  : "border-[#E4E5F0]";
          return (
            <button key={o} type="button" disabled={picked !== null} onClick={() => onPick(o)} className={`min-h-[54px] rounded-[14px] border-[1.5px] p-3 font-medium ${cls}`}>
              {HANZI.test(o) ? <Hz t={o} /> : <span>{o}</span>}
            </button>
          );
        })}
      </div>
    </>
  );
}

export function WinView({ g, ok, first }: { g: number; ok: number; first: boolean }) {
  return (
    <div className="mt-4 rounded-2xl bg-[#2E9E5B]/10 p-4 text-center">
      <b className="block text-[17px]">
        Thắng {gmGateName(g)}! ({ok}/10)
      </b>
      <span className="text-[13px] text-[#5B5A7A]">
        {first ? "+30 điểm – +100 xu – danh hiệu mới trong hồ sơ." + (GT_TITLES[g + 1] ? ` Đường sang ${gtLabel(g + 1)} đã mở.` : "") : "Bạn đã thắng trận này rồi, ôn lại rất tốt!"}
      </span>
    </div>
  );
}

export function LoseView({ left, missed, onAgain }: { left: number; missed: [string, string][]; onAgain: () => void }) {
  return (
    <>
      <div className="mb-2.5 rounded-[14px] border-2 border-[#E2B14A] bg-[#E2B14A]/10 p-3">
        <b>
          Thầy Vương còn {left} sức bền – cần hạ xuống {HP - WIN}
        </b>
        <small className="mt-1.5 block">Những câu em còn lẫn:</small>
        <ul className="mt-1.5 list-disc pl-5">
          {missed.map(([q, r], i) => (
            <li key={i}>
              <span>{q} → </span>
              <b className={HANZI.test(r) ? "font-['Noto_Serif_SC',serif] text-[18px]" : ""}>{r}</b>
            </li>
          ))}
        </ul>
      </div>
      <button type="button" onClick={onAgain} className="mt-2.5 w-full rounded-xl bg-[#EA0000] py-2.5 text-[14px] font-bold text-white">
        ⚔ Đấu lại
      </button>
    </>
  );
}
