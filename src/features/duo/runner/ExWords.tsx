/** Thử thách screens: listen-pick and match pairs. */
import { useEffect, useMemo, useRef, useState } from "react";
import { useGm } from "@/stores/gm";
import { speak } from "@/services/tts";
import { sfx } from "@/services/sfx";
import { shuffle } from "@/lib/helpers";
import type { Word } from "@/types/lesson";
import { DuoTile } from "@/features/gt/scene/bits";
import { gtPy, type DuoEx } from "../engine";
import { nhBurst } from "../fx";
import { FootIn } from "./ExIntro";
import { Foot, Opts, PlayBtn } from "./atoms";
import { type Ctx } from "./types";
import { others } from "./util";

export function ExListen({ e, ctx }: { e: DuoEx; ctx: Ctx }) {
  const w = e.w!;
  const opts = useMemo(() => shuffle([w, ...others(w, 2, 0)]), [w]);
  const [pick, setPick] = useState<Word | null>(null);
  useEffect(() => {
    const t = setTimeout(() => speak(w[0]), 150);
    return () => clearTimeout(t);
  }, [w]);
  return (
    <>
      <PlayBtn zh={w[0]} />
      <Opts
        ctx={ctx}
        opts={opts}
        sel={pick}
        onPick={(o: Word) => setPick(o)}
        render={(o: Word) => (
          <span className="block">
            <span className="font-['Noto_Serif_SC',serif] text-[22px]" lang="zh-CN">
              {o[0]}
            </span>
            {/* Vietnamese meaning under each choice (29/11) */}
            {o[2] && <small className="mt-0.5 block text-[12.5px] font-medium leading-snug text-[#5B5A7A]">{o[2]}</small>}
          </span>
        )}
      />
      <FootIn ctx={ctx}>
        <Foot
          ctx={ctx}
          can={pick != null}
          onCheck={() => {
            const ok = pick === w;
            if (ok) {
              ctx.bumpListen();
              try {
                useGm.getState().cardOwn(w[0]);
              } catch {
                /* noop */
              }
            }
            ctx.resolve(ok, `${w[0]} (${w[1]})`, w[2]);
          }}
        />
      </FootIn>
    </>
  );
}

export function ExMatch({ e, ctx }: { e: DuoEx; ctx: Ctx }) {
  const pairs = e.pairs!;
  const right = useMemo(() => shuffle(pairs.slice()), [pairs]);
  const [selL, setSelL] = useState<string | null>(null);
  const [selR, setSelR] = useState<string | null>(null);
  const [done, setDone] = useState<Set<string>>(() => new Set());
  const mist = useRef(0);

  const tryPair = (l: string | null, rk: string | null, rEl: HTMLButtonElement | null) => {
    if (l == null || rk == null) return;
    if (l === rk) {
      const nd = new Set(done);
      nd.add(l);
      setDone(nd);
      if (rEl) nhBurst(rEl);
      try {
        sfx("ok");
      } catch {
        /* noop */
      }
      speak(l);
      if (nd.size >= pairs.length) ctx.resolve(mist.current <= 1, null, mist.current ? `Sai ${mist.current} lần` : "");
    } else {
      mist.current++;
      try {
        sfx("bad");
      } catch {
        /* noop */
      }
    }
    setSelL(null);
    setSelR(null);
  };

  return (
    <>
      <div
        ref={(el) => {
          ctx.refs.current.fx = el;
        }}
        className="grid grid-cols-2 gap-3"
      >
        <div className="grid content-start gap-2.5">
          {pairs.map((w) => (
            <DuoTile
              key={w[0]}
              z={w[0]}
              py={gtPy(w[0])}
              disabled={done.has(w[0]) || ctx.S.answered}
              onClick={() => {
                if (ctx.S.answered || done.has(w[0])) return;
                setSelL(w[0]);
                speak(w[0]);
                tryPair(w[0], selR, null);
              }}
              className={selL === w[0] ? "border-[#1C1A6B] bg-[#EEF0FB]" : ""}
            />
          ))}
        </div>
        <div className="grid content-start gap-2.5">
          {right.map((w) => (
            <DuoTile
              key={w[0]}
              disabled={done.has(w[0]) || ctx.S.answered}
              onClick={(e2) => {
                if (ctx.S.answered || done.has(w[0])) return;
                setSelR(w[0]);
                tryPair(selL, w[0], e2.currentTarget);
              }}
              className={selR === w[0] ? "border-[#1C1A6B] bg-[#EEF0FB]" : ""}
            >
              <span className="text-[15px]">{w[2]}</span>
            </DuoTile>
          ))}
        </div>
      </div>
      <FootIn ctx={ctx}>
        <p className="w-full text-center text-[13.5px] text-[#6B7085]">Chạm một chữ Hán rồi chạm nghĩa của nó</p>
      </FootIn>
    </>
  );
}
