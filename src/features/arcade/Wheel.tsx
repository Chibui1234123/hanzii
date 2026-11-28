/**
 * Vòng quay may mắn (spec §13.6): 8 slices, 福 in the centre, pointer on top.
 * 1 free spin a day (card holders 2), then 5 tickets per spin. Spins 4,2 s.
 */
import { useState } from "react";
import { callHook } from "@/services/hooks";
import { toast } from "@/stores/ui";
import { ARC_SPIN_COST, WHEEL, pickSlice } from "./rules";
import { addTickets, freeSpinsLeft, freeSpinsPerDay, tickets, consumeFreeSpin } from "./store";
import { givePrize } from "./wheel-prize";

const COLS = ["#EA0000", "#FFF8EC"];
const SLICE = 360 / WHEEL.length;

export function Wheel() {
  const [rot, setRot] = useState(0);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const free = freeSpinsLeft();
  const tix = tickets();
  const can = free > 0 || tix >= ARC_SPIN_COST;

  const spin = () => {
    if (busy || !can) return;
    if (free > 0) consumeFreeSpin();
    else addTickets(-ARC_SPIN_COST);
    const i = pickSlice(Math.random());
    // slice i centre must end under the pointer (top)
    const target = 360 * 5 + (360 - (i * SLICE + SLICE / 2));
    setRot((r) => r - (r % 360) + target);
    setBusy(true);
    setMsg("");
    setTimeout(() => {
      const p = givePrize(i);
      setMsg(p.text);
      toast("🎡 " + p.text);
      if (p.big) callHook("gtConfetti");
      setBusy(false);
    }, 4200);
  };

  return (
    <div className="space-y-3 text-center text-white">
      <div className="relative mx-auto h-64 w-64">
        <span className="absolute left-1/2 top-[-6px] z-10 -translate-x-1/2 text-[28px] text-[#E2B14A]" aria-hidden="true">▼</span>
        <svg viewBox="-100 -100 200 200" className="h-full w-full" style={{ transform: `rotate(${rot}deg)`, transition: busy ? "transform 4.2s cubic-bezier(.17,.67,.2,1)" : "none" }} role="img" aria-label="Vòng quay may mắn">
          {WHEEL.map((s, i) => {
            const a0 = ((i * SLICE - 90) * Math.PI) / 180;
            const a1 = (((i + 1) * SLICE - 90) * Math.PI) / 180;
            const am = (a0 + a1) / 2;
            return (
              <g key={s.label}>
                <path d={`M0 0 L${95 * Math.cos(a0)} ${95 * Math.sin(a0)} A95 95 0 0 1 ${95 * Math.cos(a1)} ${95 * Math.sin(a1)} Z`} fill={COLS[i % 2]} stroke="#E2B14A" strokeWidth="1.5" />
                <text x={62 * Math.cos(am)} y={62 * Math.sin(am)} fill={i % 2 ? "#A61E22" : "#fff"} fontSize="10" fontWeight="700" textAnchor="middle" dominantBaseline="middle" transform={`rotate(${(am * 180) / Math.PI + 90} ${62 * Math.cos(am)} ${62 * Math.sin(am)})`}>
                  {s.label}
                </text>
              </g>
            );
          })}
          <circle r="20" fill="#E2B14A" />
          <text fontSize="22" fill="#A61E22" textAnchor="middle" dominantBaseline="central" fontFamily="Noto Serif SC, serif">福</text>
        </svg>
      </div>
      <div className="flex justify-center gap-2 text-[13px]">
        <span className="rounded-xl bg-white/10 px-3 py-1.5">Lượt miễn phí hôm nay: <b>{free}</b>/{freeSpinsPerDay()}</span>
        <span className="rounded-xl bg-white/10 px-3 py-1.5">Vé đang có: <b>{tix}</b></span>
      </div>
      <button type="button" disabled={busy || !can} onClick={spin} className="min-h-[48px] w-full max-w-xs rounded-xl bg-[#EA0000] font-bold disabled:bg-white/20">
        {free > 0 ? "Quay miễn phí" : can ? `Quay bằng ${ARC_SPIN_COST} vé` : "Chưa đủ vé"}
      </button>
      <small className="block text-white/70">{freeSpinsPerDay() > 1 ? "Thẻ học viên: 2 lượt mỗi ngày" : "Mai lại có lượt mới"}</small>
      {msg && <p className="text-[15px] font-bold text-[#FFE7A8]">{msg}</p>}
    </div>
  );
}
