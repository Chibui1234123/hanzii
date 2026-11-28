/** Ghép cặp tốc độ (spec §11.2): 6 pairs in 45 s, 300 + 10 × seconds left − 20 × misses, min 100. */
import { useRef, useState } from "react";
import { speak } from "@/services/tts";
import { sfx } from "@/services/sfx";
import { callHook } from "@/services/hooks";
import { cdqGet, cdqRand, cdqShuf, type CdqQ } from "../cdq-core";
import { DuoTile, nhBurst } from "../bits";
import type { Word } from "@/types/lesson";
import { cdqAnswer } from "./session";

export function GhepStage({ q, k, t0 }: { q: Extract<CdqQ, { t: "ghep" }>; k: number; t0: number }) {
  const cdq = cdqGet()!;
  const [selL, setSelLState] = useState<string | null>(null);
  const [selR, setSelRState] = useState<string | null>(null);
  // ref mirrors: two clicks can land in the same React batch before the
  // selection state flushes — resolve pairs against the live value.
  const selLRef = useRef<string | null>(null);
  const selRRef = useRef<string | null>(null);
  const setSelL = (v: string | null) => {
    selLRef.current = v;
    setSelLState(v);
  };
  const setSelR = (v: string | null) => {
    selRRef.current = v;
    setSelRState(v);
  };
  const [bad, setBad] = useState<string[]>([]);
  const [doneSet, setDoneSet] = useState<Set<string>>(new Set());
  const [fb, setFb] = useState("");
  const rightCol = useRef<Word[] | null>(null);
  if (!rightCol.current) rightCol.current = cdqShuf(q.pairs.slice(), cdqRand(cdq.seed + 7));
  const right = rightCol.current;

  const tryPair = (l: string, r: string) => {
    if (l === r) {
      const el = document.querySelector(`[data-cdq-r="${CSS.escape(r)}"]`);
      nhBurst(el as HTMLElement);
      const nd = new Set(doneSet);
      nd.add(l);
      setDoneSet(nd);
      speak(l);
      callHook("wmHit", [l], true);
      setSelL(null);
      setSelR(null);
      if (nd.size >= q.pairs.length) {
        const sec = (Date.now() - t0) / 1000;
        cdqAnswer(k, true, Math.max(100, 300 + Math.round(cdq.T / 1000 - sec) * 10 - cdq.miss * 20));
        setFb(`Xong sau ${Math.round(sec)} giây! Chờ mọi người…`);
      }
    } else {
      cdq.miss++;
      setBad([l, r]);
      setTimeout(() => {
        setBad([]);
        setSelL(null);
        setSelR(null);
      }, 400);
      try {
        sfx("bad");
      } catch {
        /* noop */
      }
    }
  };

  return (
    <div>
      <h3 className="text-[15px] font-bold text-[#14213D]">Ghép chữ Hán với nghĩa</h3>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-2">
          {q.pairs.map((w) => (
            <DuoTile
              key={w[0]}
              z={w[0]}
              done={doneSet.has(w[0])}
              bad={bad.includes(w[0])}
              selected={selL === w[0]}
              disabled={doneSet.has(w[0]) || !!fb}
              onClick={() => {
                if (fb) return;
                setSelL(w[0]);
                if (selRRef.current) tryPair(w[0], selRRef.current);
              }}
            />
          ))}
        </div>
        <div className="flex flex-col gap-2">
          {right.map((w) => (
            <button
              key={w[0]}
              type="button"
              data-cdq-r={w[0]}
              disabled={doneSet.has(w[0]) || !!fb}
              className={`rounded-xl border-2 px-3 py-2.5 text-[13.5px] transition ${
                doneSet.has(w[0])
                  ? "border-transparent bg-[#F0F7F1] text-[#2E7D4F] opacity-60"
                  : bad.includes(w[0])
                    ? "border-[#C8102E] bg-[#FFF3EC]"
                    : selR === w[0]
                      ? "border-[#EA0000] bg-[#FFF3EC]"
                      : "border-[#E4E5F0] bg-white enabled:hover:border-[#EA0000]"
              }`}
              onClick={() => {
                if (fb) return;
                setSelR(w[0]);
                if (selLRef.current) tryPair(selLRef.current, w[0]);
              }}
            >
              {w[2]}
            </button>
          ))}
        </div>
      </div>
      {fb ? <p className="mt-3 text-center text-[13px] font-semibold text-[#2E7D4F]">{fb}</p> : null}
    </div>
  );
}
