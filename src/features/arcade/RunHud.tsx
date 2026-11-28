/** Top bar of a 60-second run (spec §13.2): time bar (red ≤ 10 s), score, x1–x4, 3 hearts; banner + floats. */
import { ARC_DUR, ARC_LIVES, mult } from "./rules";
import type { RunState } from "./useArcRun";

export function RunHud({ st }: { st: RunState }) {
  const left = Math.max(0, ARC_DUR - st.sec);
  const low = left <= 10;
  return (
    <div className="mb-3 space-y-2">
      <div className="flex items-center gap-3 text-[14px] font-bold text-white">
        <div className="h-3 flex-1 overflow-hidden rounded-full bg-white/15">
          <i className={`block h-full rounded-full transition-[width] duration-100 ${low ? "bg-[#EA0000]" : "bg-[#E2B14A]"}`} style={{ width: `${(left / ARC_DUR) * 100}%` }} />
        </div>
        <span className={`w-10 text-right tabular-nums ${low ? "text-[#FF6B6B]" : ""}`}>{Math.ceil(left)}s</span>
      </div>
      <div className="flex items-center justify-between text-white">
        <span className="text-[13px]">
          Điểm <b className="text-[22px] tabular-nums">{st.score}</b>
        </span>
        <span className="rounded-full bg-[#E2B14A] px-2.5 py-0.5 text-[14px] font-extrabold text-[#050349]">x{mult(st.streak)}</span>
        <span aria-label={`Còn ${st.lives} mạng`} className="text-[18px] tracking-widest">
          {Array.from({ length: ARC_LIVES }, (_, i) => (i < st.lives ? "♥" : "♡")).join("")}
        </span>
      </div>
      {st.banner && <p className="text-center text-[16px] font-extrabold text-[#FFE7A8]">{st.banner}</p>}
    </div>
  );
}

/** Floating "+n" / "−1 ♥" labels drawn over the play area (positions in %). */
export function Floats({ st }: { st: RunState }) {
  return (
    <>
      {st.floats.map((f) => (
        <span
          key={f.id}
          className={`pointer-events-none absolute z-10 -translate-x-1/2 animate-[nhFloat_.9s_ease-out_forwards] text-[18px] font-extrabold ${f.txt.startsWith("+") ? "text-[#FFE7A8]" : "text-[#FF6B6B]"}`}
          style={{ left: `${f.x}%`, top: `${f.y}%` }}
        >
          {f.txt}
        </span>
      ))}
    </>
  );
}
