/** Mission end card: hearts, sticker, time, tips (spec §7.5). */
import { gtLabel } from "@/data/gt-data";
import { callHook } from "@/services/hooks";
import { useUi } from "@/stores/ui";
import { MsLine } from "../MsLine";
import { gtNS, gtUnlocked, msIdFor, msLastGet } from "../core";
import type { MsMission } from "../data";
import { CHECK, SKIP } from "./styles";

/* ---------- end card (msEnd) ---------- */

export function EndCard({ M, end, miss, onTap }: { M: MsMission; end: { first: boolean; sec: number; fr: number; gift: string }; miss: number; onTap: () => void }) {
  const n = M.n,
    b = M.b;
  const nb = b < gtNS(n) ? b + 1 : 0;
  const nn = !nb && gtUnlocked(n + 1) && msIdFor(n + 1, 1) ? n + 1 : 0;
  const goNext = () => {
    if (nb) callHook("duoStart", n, nb);
    else if (nn) callHook("duoStart", nn, 1);
    else useUi.getState().closeRoom();
  };
  const mm = Math.floor(end.sec / 60),
    ss = String(end.sec % 60).padStart(2, "0");
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <div className="text-[84px] leading-none">{M.scene.icon}</div>
      <h3 className="m-0 text-[22px] font-extrabold text-[#3D3E5C]">{end.first ? "Nhiệm vụ hoàn thành!" : "Lại một ly nữa!"}</h3>
      <div className="grid w-full grid-cols-3 gap-2">
        {[
          ["❤".repeat(end.fr) + "♡".repeat(5 - end.fr), `Thân với ${M.reward.fr}`],
          [M.reward.sticker, end.first ? "Huy hiệu mới" : "Huy hiệu"],
          [`${mm}:${ss}`, miss ? `${miss} lần Thầy gợi ý` : "Không cần gợi ý"],
        ].map(([v, t]) => (
          <div key={t} className="flex flex-col gap-1 rounded-[14px] border-2 border-[#E4E5F0] px-1.5 py-2.5">
            <b className="text-[16px] text-[#EA0000]">{v}</b>
            <small className="text-[12px] text-[#5B5A7A]">{t}</small>
          </div>
        ))}
      </div>
      {end.gift ? (
        <div className="flex w-full flex-col gap-0.5 rounded-[14px] border-2 border-[#EA0000] bg-[#EA0000]/[.06] p-2.5">
          <b>🎁 Quà hoàn thành {gtLabel(n)}: {end.gift}</b>
          <small className="text-[#5B5A7A]">Đã cất vào tủ đồ – Hồ sơ → Cửa hàng → Đeo</small>
        </div>
      ) : null}
      <details className="w-full rounded-[14px] border-2 border-[#E2B14A] bg-[#E2B14A]/10 p-3.5 text-left">
        <summary className="cursor-pointer font-extrabold">💡 {M.tips.length} mẹo nhỏ từ nhiệm vụ này</summary>
        {M.tips.map(([h, d]) => (
          <p key={h} className="mb-0 mt-2">
            <b>
              <MsLine zh={h + ": "} onTap={onTap} />
            </b>
            <MsLine zh={d} onTap={onTap} />
          </p>
        ))}
      </details>
      <div className="flex w-full flex-wrap gap-2.5">
        <button type="button" onClick={() => callHook("msStart", msLastGet())} className={`${SKIP} flex-1`}>
          Chơi lại
        </button>
        <button type="button" autoFocus onClick={goNext} className={`${CHECK} flex-1`}>
          {nb ? `Học Buổi ${nb} →` : nn ? `Sang ${gtLabel(nn)} →` : "Về lớp"}
        </button>
      </div>
    </div>
  );
}
