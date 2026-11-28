/** Đố nhanh / Nghe đoán thanh question (spec §11.2): 9 s, 100 + up to 100 for speed. */
import { useEffect, useState } from "react";
import { speak } from "@/services/tts";
import { callHook } from "@/services/hooks";
import { cdqGet, type CdqQ } from "../cdq-core";
import { nhFx } from "../bits";
import type { Word } from "@/types/lesson";
import { GhepStage } from "./GhepStage";
import { cdqAnswer } from "./session";

/* ---------- từng câu hỏi ---------- */
export function CdqStage({ k }: { k: number }) {
  const cdq = cdqGet();
  if (!cdq) return null;
  const q = cdq.Q[k];
  if (!q) return null;
  const t0 = cdq.t0 + k * cdq.T,
    bonus = () => 100 + Math.max(0, Math.round(((cdq.T - (Date.now() - t0)) / cdq.T) * 100));
  if (q.t === "ghep") return <GhepStage key={k} q={q} k={k} t0={t0} />;
  return <ChoiceStage key={k} q={q} k={k} bonus={bonus} />;
}

export function ChoiceStage({ q, k, bonus }: { q: Exclude<CdqQ, { t: "ghep" }>; k: number; bonus: () => number }) {
  const cdq = cdqGet()!;
  const [picked, setPicked] = useState<Word | string | null>(null);
  const [fb, setFb] = useState<string>("");
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => {
    if (q.t !== "mean") {
      const t = setTimeout(() => speak(q.w[0]), 150);
      return () => clearTimeout(t);
    }
  }, [q]);
  const right: Word | string = q.t === "tone" ? q.w[1] : q.w;
  const opts: (Word | string)[] = q.o as (Word | string)[];
  const answered = picked !== null;
  return (
    <div>
      {cdq.N > 1 ? <p className="text-[12px] font-semibold text-[#8A8FA8]">{`Câu ${k + 1}/${cdq.N}`}</p> : null}
      {q.t === "mean" ? (
        <>
          <h3 className="text-[15px] font-bold text-[#14213D]">Chữ này nghĩa là gì?</h3>
          <div className="my-3 text-center">
            <span className="block font-['Noto_Serif_SC',serif] text-3xl font-semibold text-[#14213D]">{q.w[0]}</span>
            <span className="text-[13px] font-medium text-[#C8102E]">{q.w[1]}</span>
          </div>
        </>
      ) : (
        <>
          <h3 className="text-[15px] font-bold text-[#14213D]">{q.t === "tone" ? "Nghe và chọn đúng dấu thanh" : "Nghe và chọn chữ đúng"}</h3>
          <button type="button" className="mx-auto my-2 block rounded-full border border-[#E4E5F0] px-3 py-1.5 text-lg" onClick={() => speak(q.w[0])}>
            🔊
          </button>
          {q.t === "tone" ? <div className="mb-2 text-center font-['Noto_Serif_SC',serif] text-2xl font-semibold text-[#14213D]">{q.w[0]}</div> : null}
        </>
      )}
      <div className="grid grid-cols-2 gap-2">
        {opts.map((o, i) => {
          const isRight = o === right;
          return (
            <button
              key={i}
              type="button"
              disabled={answered}
              className={`rounded-xl border px-3 py-2.5 text-[14px] transition disabled:opacity-70 ${
                answered && isRight
                  ? "border-[#2E7D4F] bg-[#F0F7F1] font-semibold text-[#2E7D4F]"
                  : answered && o === picked
                    ? "border-[#C8102E] bg-[#FFF3EC] text-[#C8102E]"
                    : "border-[#E4E5F0] bg-white enabled:hover:border-[#EA0000]"
              }`}
              onClick={(e) => {
                if (answered) return;
                const good = o === right;
                setPicked(o);
                setOk(good);
                cdqAnswer(k, good, bonus());
                nhFx(e.currentTarget as HTMLElement, good);
                callHook("wmHit", [q.w[0]], good);
                setFb(good ? "Đúng! Chờ mọi người trả lời…" : `Đáp án: ${q.w[0]} ${q.w[1]} – ${q.w[2]}`);
              }}
            >
              {q.t === "mean" ? <span>{(o as Word)[2]}</span> : q.t === "tone" ? <span>{o as string}</span> : <span className="font-['Noto_Serif_SC',serif] text-lg">{(o as Word)[0]}</span>}
            </button>
          );
        })}
      </div>
      {fb ? <p className={`mt-3 text-center text-[13px] font-semibold ${ok ? "text-[#2E7D4F]" : "text-[#C8102E]"}`}>{fb}</p> : null}
    </div>
  );
}
