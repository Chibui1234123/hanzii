/** Thử thách screens: tiles, translate and fill-the-blank. */
import { useEffect, useMemo, useState } from "react";
import { GT_LESSONS } from "@/data/gt-data";
import { speak } from "@/services/tts";
import { shuffle } from "@/lib/helpers";
import type { Word } from "@/types/lesson";
import { DuoTile, HzP } from "@/features/gt/scene/bits";
import { duoTok, gtPy, type DuoEx } from "../engine";
import { FootIn } from "./ExIntro";
import { Foot, Opts, WordCard } from "./atoms";
import { type Ctx } from "./types";

export function ExTiles({ e, ctx }: { e: DuoEx; ctx: Ctx }) {
  const l = e.l!;
  const tgt = useMemo(() => duoTok(l[2]), [l]);
  const bank = useMemo(() => {
    const all = ctx.S.W.map((w) => w[0]);
    const extra = shuffle(all.filter((z) => !tgt.includes(z) && z.length <= 3)).slice(
      0,
      Math.max(2, 6 - tgt.length),
    );
    return shuffle([...tgt, ...extra]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [e]);
  const [chosen, setChosen] = useState<number[]>([]);

  return (
    <>
      <div className="rounded-2xl bg-[#F4F5FA] px-4 py-3 text-[18px] text-[#14163A]">{l[4]}</div>
      <div
        ref={(el) => {
          ctx.refs.current.fx = el;
        }}
        className="flex min-h-[64px] flex-wrap content-start items-start gap-2 border-b-2 border-[#E3E6EF] pb-2"
      >
        {chosen.map((id) => (
          <DuoTile
            key={id}
            z={bank[id]}
            py={gtPy(bank[id])}
            onClick={() => {
              if (ctx.S.answered) return;
              setChosen((c) => c.filter((x) => x !== id));
            }}
          />
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-2 pt-2">
        {bank.map((z, id) =>
          chosen.includes(id) ? (
            <span key={id} className="inline-flex min-h-[48px] items-center rounded-xl bg-[#E3E6EF] px-3.5" aria-hidden>
              <span className="invisible font-['Noto_Serif_SC',serif] text-[20px]">{z}</span>
            </span>
          ) : (
            <DuoTile
              key={id}
              z={z}
              py={gtPy(z)}
              onClick={() => {
                if (ctx.S.answered) return;
                setChosen((c) => [...c, id]);
                speak(z);
              }}
            />
          ),
        )}
      </div>
      <FootIn ctx={ctx}>
        <Foot
          ctx={ctx}
          can={chosen.length > 0}
          onCheck={() => {
            const ok = chosen.map((id) => bank[id]).join("") === tgt.join("");
            if (ok) speak(l[2]);
            ctx.resolve(ok, l[2], l[3]);
          }}
        />
      </FootIn>
    </>
  );
}

export function ExTrans({ e, ctx }: { e: DuoEx; ctx: Ctx }) {
  const l = e.l!;
  const opts = useMemo(() => {
    const pool2 = Object.values(GT_LESSONS)
      .flatMap((L) => L.dialog.flatMap((x) => x.lines))
      .map((x) => x[4])
      .filter((v) => v !== l[4]);
    return shuffle([l[4], ...shuffle([...new Set(pool2)]).slice(0, 2)]);
  }, [l]);
  const [pick, setPick] = useState<string | null>(null);
  useEffect(() => {
    const t = setTimeout(() => speak(l[2]), 150);
    return () => clearTimeout(t);
  }, [l]);
  return (
    <>
      <WordCard w={[l[2], l[3]]} sent />
      <Opts ctx={ctx} opts={opts} sel={pick} onPick={(o: string) => setPick(o)} render={(o: string) => <span>{o}</span>} />
      <FootIn ctx={ctx}>
        <Foot ctx={ctx} can={pick != null} onCheck={() => ctx.resolve(pick === l[4], l[4])} />
      </FootIn>
    </>
  );
}

export function ExBlank({ e, ctx }: { e: DuoEx; ctx: Ctx }) {
  const l = e.l!;
  const w = e.w!;
  const i = l[2].indexOf(w[0]);
  const opts = useMemo(
    () => shuffle([w, ...shuffle((e.W || []).filter((w2) => w2[0] !== w[0] && !l[2].includes(w2[0]))).slice(0, 3)]),
    [e, l, w],
  );
  const [pick, setPick] = useState<Word | null>(null);
  return (
    <>
      <div
        ref={(el) => {
          ctx.refs.current.fx = el;
        }}
        className="flex flex-wrap items-baseline justify-center gap-1 text-[28px] text-[#14163A]"
      >
        <span className="font-['Noto_Serif_SC',serif]">{l[2].slice(0, i)}</span>
        <span className="min-w-[2em] border-b-[3px] border-[#1C1A6B] text-center font-['Noto_Serif_SC',serif] text-[#1C1A6B]">
          {pick ? pick[0] : "＿＿"}
        </span>
        <span className="font-['Noto_Serif_SC',serif]">{l[2].slice(i + w[0].length)}</span>
      </div>
      <div className="rounded-2xl bg-[#F4F5FA] px-4 py-3 text-[18px] text-[#14163A]">{l[4]}</div>
      <Opts
        ctx={ctx}
        opts={opts}
        sel={pick}
        onPick={(o: Word) => setPick(o)}
        render={(o: Word) => <HzP t={o[0]} py={gtPy(o[0])} className="text-[20px]" />}
      />
      <FootIn ctx={ctx}>
        <Foot
          ctx={ctx}
          can={pick != null}
          onCheck={() => {
            const ok = pick === w;
            if (ok) speak(l[2]);
            ctx.resolve(ok, w[0]);
          }}
        />
      </FootIn>
    </>
  );
}
