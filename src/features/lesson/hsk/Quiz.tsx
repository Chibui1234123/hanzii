/** HSK floor (hidden while GT_ONLY): quick 5-question check. */
import { useEffect, useMemo, useRef, useState } from "react";
import type { Word } from "@/types/lesson";
import { LEVELS, PER_DAY, unlocked } from "@/lib/curriculum";
import { usePlayer } from "@/stores/player";
import { dstr, shuffle } from "@/lib/helpers";
import { speak } from "@/services/tts";
import { Spk, Hz } from "../../ui-bits";
import { LVN } from "@/game/world/geometry";

export function Quiz({ lv, onBack }: { lv: number; onBack: () => void }) {
  const pool = LEVELS[lv].slice(0, Math.max(PER_DAY, unlocked(lv)));
  const [qs, setQs] = useState<Word[]>(() => shuffle(pool).slice(0, 5));
  const [k, setK] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const award = usePlayer((s) => s.award);
  const bump = usePlayer((s) => s.bump);
  const doneAwarded = useRef(false);

  const reset = () => {
    setQs(shuffle(pool).slice(0, 5));
    setK(0);
    setScore(0);
    setPicked(null);
    doneAwarded.current = false;
  };

  const done = qs.length > 0 && k >= qs.length;
  // award in an effect — bump()/award() mutate stores; calling them inside
  // render crashes the whole tree ("Cannot update while rendering").
  useEffect(() => {
    if (!done || doneAwarded.current) return;
    doneAwarded.current = true;
    if (score === qs.length)
      bump((S) => {
        S.quizPerfect++;
      });
    award(`quiz:${lv}:${dstr()}`, score * 2, `kiểm tra nhanh ${LVN(lv)}`);
  }, [done, score, qs.length, lv, bump, award]);

  // stable per-question options — shuffling in render would rearrange the
  // buttons on every re-render. Must stay above the early returns below
  // (hook order) — compute an empty list once the quiz is done.
  const viKey = qs[k]?.[2];
  const opts = useMemo(
    () =>
      viKey === undefined
        ? []
        : shuffle([viKey, ...shuffle(LEVELS[lv].filter((w) => w[2] !== viKey)).slice(0, 3).map((w) => w[2])]),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [qs, k, lv],
  );

  if (!qs.length) return null;

  if (k >= qs.length) {
    return (
      <div>
        <div className="my-4 rounded-2xl bg-[#050349] p-5 text-center text-white">
          <b className="block text-3xl">
            {score}/{qs.length}
          </b>
          <span className="text-[13px] text-white/75">câu đúng</span>
        </div>
        {score > 0 ? null : null}
        <div className="flex gap-2">
          <button type="button" onClick={reset} className="flex-1 rounded-xl border-2 border-[#E4E5F0] py-2 text-[14px] font-semibold">
            Làm lại
          </button>
          <button type="button" onClick={onBack} className="flex-1 rounded-xl border-2 border-[#E4E5F0] py-2 text-[14px] font-semibold">
            Về bài học
          </button>
        </div>
      </div>
    );
  }

  const [zh, py, vi] = qs[k];

  return (
    <div>
      <div className="mb-2 flex justify-between text-[12px] font-semibold text-[#5B5A7A]">
        <span>
          Câu {k + 1}/{qs.length}
        </span>
        <span>Đúng {score}</span>
      </div>
      <div className="mb-3 flex items-center justify-center gap-3 rounded-2xl bg-[#F6F4EF] py-5">
        <Hz t={zh} py={py} className="text-3xl" />
        <Spk zh={zh} />
      </div>
      <p className="mb-2 text-[13px] text-[#5B5A7A]">Chọn nghĩa đúng:</p>
      <div className="grid gap-2">
        {opts.map((t) => {
          const isPick = picked === t;
          const cls = picked
            ? t === vi
              ? "border-[#2E7D4F] bg-[#F0F7F1] text-[#2E7D4F]"
              : isPick
                ? "border-[#C8102E] bg-[#FFF3EC] text-[#C8102E]"
                : "border-[#E4E5F0] opacity-60"
            : "border-[#E4E5F0] hover:border-[#EA0000]";
          return (
            <button
              key={t}
              type="button"
              disabled={!!picked}
              onClick={() => {
                setPicked(t);
                if (t === vi) setScore((x) => x + 1);
                speak(zh);
                setTimeout(() => {
                  setPicked(null);
                  setK((x) => x + 1);
                }, 900);
              }}
              className={`rounded-xl border-2 px-4 py-2.5 text-left text-[14px] font-semibold ${cls}`}
            >
              {t}
            </button>
          );
        })}
      </div>
    </div>
  );
}
