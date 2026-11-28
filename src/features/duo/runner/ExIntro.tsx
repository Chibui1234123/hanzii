/** Thử thách screens: scene card and teach card (spec §7.4 types teach). */
import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useWm } from "@/stores/wm";
import { useGm } from "@/stores/gm";
import { speak } from "@/services/tts";
import type { Word } from "@/types/lesson";
import { HzP } from "@/features/gt/scene/bits";
import { gtPy, type DuoEx } from "../engine";
import { ContBtn } from "./atoms";
import { type Ctx } from "./types";
import { useReadSeq } from "./util";

/* ---------- exercise components (duoNext branches) ---------- */
export function FootIn({ ctx, children }: { ctx: Ctx; children: ReactNode }) {
  if (!ctx.footEl || ctx.res) return null;
  return createPortal(children, ctx.footEl);
}

export function ExScene({ e, ctx }: { e: DuoEx; ctx: Ctx }) {
  const d = e.d!;
  const idx = useReadSeq(d.lines.map((l) => l[2]), e);
  return (
    <>
      <p className="text-center text-[14px] text-[#6B7085]">{d.scene}</p>
      <div className="grid gap-2">
        {d.lines.map((l, i) => (
          <button
            key={i}
            type="button"
            onClick={() => speak(l[2])}
            className={`grid grid-cols-[auto_1fr] items-center gap-x-2.5 rounded-xl border-2 border-[#E3E6EF] bg-white px-3 py-2 text-left ${
              l[1] === "a" ? "border-l-4 border-l-[#1C1A6B]" : ""
            } ${idx === i ? "border-[#1C1A6B] bg-[#EEF0FB]" : ""}`}
          >
            <span className="row-span-2 font-['Noto_Serif_SC',serif] text-[18px] text-[#C8102E]">
              {l[0]}
            </span>
            <HzP t={l[2]} py={gtPy(l[2])} align="start" className="text-[20px]" />
            <small className="col-start-2 text-[12.5px] text-[#6B7085]">{l[4]}</small>
          </button>
        ))}
      </div>
      <FootIn ctx={ctx}>
        <ContBtn ctx={ctx} />
      </FootIn>
    </>
  );
}

export function ExTeach({ e, ctx }: { e: DuoEx; ctx: Ctx }) {
  const g = e.g as Word[];
  useEffect(() => {
    try {
      useWm.getState().seen(g.map((w) => w[0]));
    } catch {
      /* noop */
    }
    g.forEach((w) => {
      try {
        useGm.getState().cardSeen(w[0]);
      } catch {
        /* noop */
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [e]);
  const idx = useReadSeq(g.map((w) => w[0]), e);
  return (
    <>
      <div className="grid gap-2.5">
        {g.map((w, i) => (
          <button
            key={i}
            type="button"
            onClick={() => speak(w[0])}
            className={`grid grid-cols-[auto_1fr] items-center gap-x-3.5 rounded-xl border-2 border-[#E3E6EF] bg-white px-4 py-3 text-left ${
              idx === i ? "border-[#1C1A6B] bg-[#EEF0FB]" : ""
            }`}
          >
            <span className="row-span-2 font-['Noto_Serif_SC',serif] text-[36px] leading-[1.15] text-[#14163A]" lang="zh-CN">
              {w[0]}
            </span>
            <span className="text-[14px] text-[#6B7085]">{w[1]}</span>
            <span className="font-bold text-[#14163A]">{w[2]}</span>
          </button>
        ))}
      </div>
      <p className="text-center text-[13.5px] text-[#6B7085]">Nghe và nhớ nghĩa, ngay sau đây sẽ dùng.</p>
      <FootIn ctx={ctx}>
        <ContBtn ctx={ctx} />
      </FootIn>
    </>
  );
}
