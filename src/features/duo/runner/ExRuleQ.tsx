/** Thử thách screens: rule question and choose-the-meaning. */
import { useEffect, useMemo, useState } from "react";
import { useGm } from "@/stores/gm";
import { speak } from "@/services/tts";
import { shuffle } from "@/lib/helpers";
import type { Word, Tri } from "@/types/lesson";
import { type DuoEx } from "../engine";
import { FootIn } from "./ExIntro";
import { ruleqPicks } from "./ExTone";
import { Foot, Opts, PlayBtn, WordCard } from "./atoms";
import { type Ctx } from "./types";
import { others } from "./util";
import { viOf } from "@/data/listen-meanings";

export function ruleqItem(e: DuoEx): Tri | null {
  let r = ruleqPicks.get(e);
  if (r === undefined) {
    const E = e.r!.ex;
    const tw = E.filter((x) => /^→/.test(x[2] || ""));
    if (!tw.length && E.length < 2) return null;
    const src = tw.length ? tw : E;
    r = src[Math.floor(Math.random() * src.length)] || src[0];
    ruleqPicks.set(e, r);
  }
  return r;
}

export function ExRuleQ({ e, ctx }: { e: DuoEx; ctx: Ctx }) {
  const E = e.r!.ex;
  const r = ruleqItem(e);
  const isTw = !!r && /^→/.test(r[2] || "");
  const [pick, setPick] = useState<unknown>(null);
  const opts = useMemo(
    () =>
      !r
        ? []
        : isTw
          ? shuffle([(r[2] || "").replace(/^→\s*/, ""), r[1]])
          : shuffle(E.slice(0, 4)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [e],
  );
  const z = r ? r[0].replace(/[，。！？]/g, " ") : "";
  useEffect(() => {
    if (r && !isTw) {
      const t = setTimeout(() => speak(z), 200);
      return () => clearTimeout(t);
    }
  }, [r, isTw, z]);
  useEffect(() => {
    if (!r) ctx.advance();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [r]);
  if (!r) return null;
  if (isTw) {
    const right = (r[2] || "").replace(/^→\s*/, "");
    return (
      <>
        <div className="flex justify-center font-['Noto_Serif_SC',serif] text-[30px] text-[#14163A]" lang="zh-CN">
          {r[0]}
        </div>
        <Opts ctx={ctx} opts={opts} sel={pick} onPick={(o) => setPick(o)} render={(o: string) => <span>{o}</span>} />
        <FootIn ctx={ctx}>
          <Foot
            ctx={ctx}
            can={pick != null}
            onCheck={() => {
              if (pick === right) speak(r[0]);
              ctx.resolve(pick === right, right);
            }}
          />
        </FootIn>
      </>
    );
  }
  return (
    <>
      <PlayBtn zh={z} />
      <Opts
        ctx={ctx}
        opts={opts}
        sel={pick}
        onPick={(o) => setPick(o)}
        render={(o: Tri) => (
          <span className="block">
            <span className="font-['Noto_Serif_SC',serif]" lang="zh-CN">
              {o[0]}
            </span>
            {/* Vietnamese meaning under each choice (29/11) */}
            {(o[2] && !/^→/.test(o[2]) ? o[2] : viOf(o[0])) && (
              <small className="mt-0.5 block text-[12.5px] font-medium leading-snug text-[#5B5A7A]">{o[2] && !/^→/.test(o[2]) ? o[2] : viOf(o[0])}</small>
            )}
          </span>
        )}
      />
      <FootIn ctx={ctx}>
        <Foot ctx={ctx} can={pick != null} onCheck={() => ctx.resolve(pick === r, `${r[0]} (${r[1]})`)} />
      </FootIn>
    </>
  );
}

export function ExMean({ e, ctx }: { e: DuoEx; ctx: Ctx }) {
  const w = e.w!;
  const opts = useMemo(() => shuffle([w, ...others(w, 3, 2)]), [w]);
  const [pick, setPick] = useState<Word | null>(null);
  useEffect(() => {
    const t = setTimeout(() => speak(w[0]), 150);
    return () => clearTimeout(t);
  }, [w]);
  return (
    <>
      <WordCard w={[w[0], w[1]]} />
      <Opts
        ctx={ctx}
        opts={opts}
        sel={pick}
        onPick={(o: Word) => setPick(o)}
        render={(o: Word) => <span>{o[2]}</span>}
      />
      <FootIn ctx={ctx}>
        <Foot
          ctx={ctx}
          can={pick != null}
          onCheck={() => {
            const ok = pick === w;
            if (ok) {
              try {
                useGm.getState().cardOwn(w[0]);
              } catch {
                /* noop */
              }
            }
            ctx.resolve(ok, w[2]);
          }}
        />
      </FootIn>
    </>
  );
}
