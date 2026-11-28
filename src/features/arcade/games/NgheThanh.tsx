/**
 * Nghe thanh điệu 60 s (spec §13.3): 🔊, pinyin without the tone mark,
 * "Âm này mang thanh mấy?", 4 buttons "mā thanh 1"… Right → 10 × multiplier,
 * then show "chữ pinyin: nghĩa". Wrong or the question timer
 * (6/5/4/3,5 s by speed level) running out: −1 heart.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { speak } from "@/services/tts";
import { baseOf, markTone, toneOf } from "@/lib/pinyin";
import type { Word } from "@/types/lesson";
import { T } from "../rules";
import { pick, type GameProps } from "./types";

/** One-syllable words with a real tone 1–4. */
const usable = (pool: Word[]) => pool.filter((w) => [...w[0]].length === 1 && toneOf(w[1]) >= 1 && toneOf(w[1]) <= 4);

export function NgheThanh({ pool, api }: GameProps) {
  const words = useMemo(() => usable(pool), [pool]);
  const [w, setW] = useState<Word>(() => pick(words.length ? words : pool));
  const [shown, setShown] = useState<"" | "ok" | "bad">("");
  const [left, setLeft] = useState(T.toneQuestion[api.level]);
  const limit = useRef(T.toneQuestion[api.level]);
  const tone = toneOf(w[1]);
  const base = baseOf(w[1]);

  const next = () => {
    limit.current = T.toneQuestion[api.level];
    setLeft(limit.current);
    setW(pick(words.length ? words : pool));
    setShown("");
  };

  useEffect(() => {
    if (shown) return;
    speak(w[0]);
    const t0 = performance.now();
    const iv = setInterval(() => {
      const l = limit.current - (performance.now() - t0) / 1000;
      setLeft(Math.max(0, l));
      if (l <= 0) {
        clearInterval(iv);
        api.wrong();
        setShown("bad");
        setTimeout(next, 900);
      }
    }, 100);
    return () => clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w, shown]);

  const answer = (n: number) => {
    if (shown) return;
    const ok = n === tone;
    if (ok) api.hit(10, { x: 50, y: 40 });
    else api.wrong({ x: 50, y: 40 });
    setShown(ok ? "ok" : "bad");
    setTimeout(next, 900);
  };

  return (
    <div className="space-y-3 text-center text-white">
      <button type="button" onClick={() => speak(w[0])} aria-label="Nghe lại" className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#EA0000] text-[28px]">
        🔊
      </button>
      <b className="block text-[26px] tracking-wide">{base}</b>
      <p className="text-[13px] text-white/80">Âm này mang thanh mấy?</p>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/15">
        <i className="block h-full bg-[#E2B14A]" style={{ width: `${(left / limit.current) * 100}%` }} />
      </div>
      <div className="grid grid-cols-2 gap-2">
        {[1, 2, 3, 4].map((n) => (
          <button
            key={n}
            type="button"
            disabled={!!shown}
            onClick={() => answer(n)}
            className={`min-h-[54px] rounded-xl font-bold text-[#050349] ${shown && n === tone ? "bg-[#E3F5E9]" : "bg-[#FFF8EC]"} disabled:opacity-80`}
          >
            <span className="text-[18px]">{markTone(base, n)}</span> <span className="text-[13px]">thanh {n}</span>
          </button>
        ))}
      </div>
      {shown && (
        <p className={`text-[15px] ${shown === "ok" ? "text-[#B8F5C8]" : "text-[#FFB4B4]"}`}>
          <span className="font-['Noto_Serif_SC',serif] text-[20px]">{w[0]}</span> {w[1]}: {w[2]}
        </p>
      )}
    </div>
  );
}
