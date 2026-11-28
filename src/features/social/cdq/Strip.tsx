/** Players strip: avatar, name, score, last answer mark. */
import { avatarSvgUri } from "@/game/entities/avatar-svg";
import { type CdqPlayerRow } from "../cdq-core";

export function PlayerStrip({ rows }: { rows: CdqPlayerRow[] }) {
  return (
    <div className="mb-2 flex flex-wrap items-center gap-2">
      {rows.map((p, i) => (
        <div key={i} className={`flex items-center gap-1.5 rounded-full border py-0.5 pl-0.5 pr-2.5 ${p.me ? "border-[#E2B14A] bg-[#FFFBEF]" : "border-[#E4E5F0] bg-white"}`}>
          <img alt="" src={avatarSvgUri(p.h, p.lv, 0)} className="h-7 w-7 rounded-full" />
          <span className="leading-tight">
            <b className="block max-w-[110px] truncate text-[12px] text-[#14213D]">{p.n + (p.bot ? " – bạn ảo" : "")}</b>
            <span className="block text-[10.5px] text-[#5B5A7A]">{`${p.score} điểm`}</span>
          </span>
          {p.st !== undefined ? (
            <i className={`grid h-4 w-4 place-items-center rounded-full text-[10px] not-italic text-white ${p.st ? "bg-[#2E7D4F]" : "bg-[#C8102E]"}`}>{p.st ? "✓" : "✗"}</i>
          ) : null}
        </div>
      ))}
    </div>
  );
}
