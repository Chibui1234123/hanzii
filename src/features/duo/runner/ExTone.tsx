/** Thử thách screens: four tones, tone question (number + marked pinyin + Thanh n), tone words, rule card. */
import { useEffect, useMemo, useState } from "react";
import { speak } from "@/services/tts";
import type { Tri } from "@/types/lesson";
import { GtHzButton } from "@/features/gt/scene/bits";
import { gtPy, libToneVars, type DuoEx } from "../engine";
import { FootIn } from "./ExIntro";
import { ContBtn, Foot, Opts, PlayBtn } from "./atoms";
import { type Ctx } from "./types";
import { useReadSeq } from "./util";

export function ExTone({ e, ctx }: { e: DuoEx; ctx: Ctx }) {
  const tones = e.tones!;
  const idx = useReadSeq(tones.map((t) => t[0]), e);
  return (
    <>
      <div className="grid grid-cols-2 gap-2.5">
        {tones.map((t, i) => (
          <button
            key={i}
            type="button"
            onClick={() => speak(t[0])}
            className={`grid grid-cols-[auto_1fr] items-center gap-x-3.5 rounded-xl border-2 border-[#E3E6EF] bg-white px-4 py-3 text-left ${
              idx === i ? "border-[#1C1A6B] bg-[#EEF0FB]" : ""
            }`}
          >
            <span className="row-span-2 font-['Noto_Serif_SC',serif] text-[36px] leading-[1.15] text-[#14163A]" lang="zh-CN">
              {t[0]}
            </span>
            <span className="text-[14px] text-[#6B7085]">{t[1]}</span>
            <span className="font-bold text-[#14163A]">{t[2]}</span>
            <small className="col-start-2 text-[12px] text-[#6B7085]">{t[3]}</small>
          </button>
        ))}
      </div>
      <p className="text-center text-[13.5px] text-[#6B7085]">Cùng một âm, đổi thanh là đổi nghĩa.</p>
      <FootIn ctx={ctx}>
        <ContBtn ctx={ctx} />
      </FootIn>
    </>
  );
}

export function ExToneQ({ e, ctx }: { e: DuoEx; ctx: Ctx }) {
  const r = useMemo(() => e.tones![Math.floor(Math.random() * e.tones!.length)], [e]);
  const [pick, setPick] = useState<unknown>(null);
  useEffect(() => {
    const t = setTimeout(() => speak(r[0]), 200);
    return () => clearTimeout(t);
  }, [r]);
  return (
    <>
      <PlayBtn zh={r[0]} />
      <Opts
        ctx={ctx}
        opts={e.tones!}
        sel={pick}
        onPick={(o) => setPick(o)}
        render={(o: [string, string, string, string]) => (
          <span className="flex items-baseline gap-2">
            <small className="font-bold text-[#8A8FA8]">{e.tones!.indexOf(o) + 1}</small>
            <b className="text-[18px]">{o[1]}</b>
            <span>{o[2]}</span>
          </span>
        )}
      />
      <FootIn ctx={ctx}>
        <Foot
          ctx={ctx}
          can={pick != null}
          onCheck={() => ctx.resolve(pick === r, `${r[2]} – ${r[0]} ${r[1]}`)}
        />
      </FootIn>
    </>
  );
}

export function ExToneW({ e, ctx }: { e: DuoEx; ctx: Ctx }) {
  const w = e.w!;
  const V = useMemo(() => libToneVars(w[1]) || [w[1]], [w]);
  const [pick, setPick] = useState<unknown>(null);
  useEffect(() => {
    const t = setTimeout(() => speak(w[0]), 200);
    return () => clearTimeout(t);
  }, [w]);
  return (
    <>
      <PlayBtn zh={w[0]} />
      <div className="flex justify-center font-['Noto_Serif_SC',serif] text-[30px] text-[#14163A]" lang="zh-CN">
        {w[0]}
      </div>
      <Opts
        ctx={ctx}
        opts={V}
        sel={pick}
        onPick={(o) => setPick(o)}
        render={(o: string) => <span>{o}</span>}
      />
      <FootIn ctx={ctx}>
        <Foot ctx={ctx} can={pick != null} onCheck={() => ctx.resolve(pick === w[1], `${w[1]} – ${w[2]}`)} />
      </FootIn>
    </>
  );
}

export function ExRule({ e, ctx }: { e: DuoEx; ctx: Ctx }) {
  const r = e.r!;
  const ex = r.ex.slice(0, 4);
  const idx = useReadSeq(ex.map((x) => x[0].replace(/[，。！？]/g, " ")), e);
  return (
    <>
      <p className="text-[17px] leading-relaxed text-[#14163A]">{r.d}</p>
      <div className="flex flex-wrap gap-2">
        {ex.map((x, i) => (
          <span key={i} className={idx === i ? "rounded-xl ring-2 ring-[#1C1A6B] ring-offset-1" : ""}>
            <GtHzButton zh={x[0]} py={x[1] || gtPy(x[0])} extra={x[2]} />
          </span>
        ))}
      </div>
      <FootIn ctx={ctx}>
        <ContBtn ctx={ctx} />
      </FootIn>
    </>
  );
}

/* ruleq picks one random example — memoised per exercise object so the header
 * and the body agree on which item was picked. */
export const ruleqPicks = new WeakMap<DuoEx, Tri>();
