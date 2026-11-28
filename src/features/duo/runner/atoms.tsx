/** Shared Thử thách atoms: option list, Kiểm tra footer, play button, word card. */
import { type ReactNode } from "react";
import { speak } from "@/services/tts";
import { type Ctx } from "./types";

/* ---------- shared atoms ---------- */
export function Opts({
  ctx,
  opts,
  sel,
  onPick,
  render,
}: {
  ctx: Ctx;
  opts: unknown[];
  sel: unknown;
  onPick: (o: never, el: HTMLButtonElement) => void;
  render: (o: never) => ReactNode;
}) {
  return (
    <div className="grid gap-2.5">
      {opts.map((o, i) => (
        <button
          key={i}
          type="button"
          disabled={ctx.S.answered}
          ref={(el) => {
            ctx.refs.current.opts[i] = el;
          }}
          onClick={(e) => {
            if (ctx.S.answered) return;
            ctx.refs.current.fx = e.currentTarget;
            onPick(o as never, e.currentTarget);
          }}
          className={`flex min-h-[56px] items-center gap-3 rounded-[10px] border-2 border-[#E3E6EF] bg-white px-4 py-3 text-left text-[17px] text-[#14163A] transition hover:border-[#14163A] disabled:cursor-default ${
            sel === o ? "border-[#1C1A6B] bg-[#EEF0FB]" : ""
          }`}
        >
          <span
            className={`grid h-7 w-7 flex-none place-items-center rounded-lg border-2 text-[13px] font-bold ${
              sel === o ? "border-[#1C1A6B] text-[#1C1A6B]" : "border-[#E3E6EF] text-[#6B7085]"
            }`}
          >
            {i + 1}
          </span>
          {render(o as never)}
        </button>
      ))}
    </div>
  );
}

export function Foot({
  ctx,
  can,
  onCheck,
  skipTxt,
  onSkip,
  label,
}: {
  ctx: Ctx;
  can: boolean;
  onCheck: () => void;
  skipTxt?: string;
  onSkip?: () => void;
  label?: string;
}) {
  return (
    <>
      {skipTxt ? (
        <button
          type="button"
          onClick={onSkip}
          className="rounded-xl border-2 border-[#E3E6EF] px-4 py-3 text-[14px] font-bold text-[#6B7085]"
        >
          {skipTxt}
        </button>
      ) : null}
      <button
        type="button"
        ref={(el) => {
          ctx.refs.current.check = el;
        }}
        disabled={!can}
        onClick={onCheck}
        className="ml-auto min-w-[150px] rounded-2xl bg-[#EA0000] px-6 py-3.5 text-[16px] font-extrabold uppercase tracking-wide text-white shadow-[0_4px_0_#A61E22] disabled:bg-[#E3E6EF] disabled:text-[#6B7085] disabled:shadow-[0_4px_0_#C9CEDC]"
      >
        {label || "Kiểm tra"}
      </button>
    </>
  );
}

export function ContBtn({ ctx, label }: { ctx: Ctx; label?: string }) {
  return (
    <button
      type="button"
      autoFocus
      ref={(el) => {
        ctx.refs.current.check = el;
      }}
      onClick={() => ctx.advance(true)}
      className="ml-auto min-w-[150px] rounded-2xl bg-[#EA0000] px-6 py-3.5 text-[16px] font-extrabold uppercase tracking-wide text-white shadow-[0_4px_0_#A61E22]"
    >
      {label || "Tiếp tục"}
    </button>
  );
}

export function PlayBtn({ zh, small }: { zh: string; small?: boolean }) {
  return (
    <button
      type="button"
      aria-label="Nghe lại"
      onClick={() => speak(zh)}
      className={`grid place-items-center self-center rounded-3xl border-0 bg-[#1C1A6B] text-white shadow-[0_5px_0_#050349] ${
        small ? "h-14 w-14 text-2xl" : "h-24 w-24 text-[42px]"
      }`}
    >
      🔊
    </button>
  );
}

export function WordCard({ w, sent }: { w: [string, string]; sent?: boolean }) {
  return (
    <button
      type="button"
      onClick={() => speak(w[0])}
      className="relative flex min-w-[180px] flex-col items-center gap-1 self-center rounded-2xl border-2 border-[#E3E6EF] px-7 py-4 text-[#14163A]"
    >
      <span
        className={`font-['Noto_Serif_SC',serif] leading-[1.15] ${sent ? "text-[28px]" : "text-[48px]"}`}
        lang="zh-CN"
      >
        {w[0]}
      </span>
      <span className="text-[15px] text-[#6B7085]">{w[1]}</span>
      <span className="absolute right-2.5 top-2 text-base">🔊</span>
    </button>
  );
}
