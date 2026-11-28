/**
 * Nối từ 60 s (spec §13.3): 2 columns, characters (+pinyin) vs meanings.
 * 4 pairs (5 from speed level 2). Tap a character then its meaning (or the
 * reverse). 10 per pair × multiplier; clearing the board +20 × multiplier
 * (not counted in the streak), new board after 0,4 s. Wrong pair: −1 heart.
 */
import { useMemo, useRef, useState, type MouseEvent } from "react";
import { shuffle } from "@/lib/helpers";
import { speak } from "@/services/tts";
import type { Word } from "@/types/lesson";
import { pctAt, type GameProps } from "./types";

type Sel = { side: "zh" | "vi"; zh: string } | null;

function newBoard(pool: Word[], n: number): Word[] {
  return shuffle(pool).slice(0, n);
}

export function NoiTu({ pool, api }: GameProps) {
  const box = useRef<HTMLDivElement>(null);
  const [board, setBoard] = useState(() => newBoard(pool, api.level >= 2 ? 5 : 4));
  const [done, setDone] = useState<string[]>([]);
  const [sel, setSel] = useState<Sel>(null);
  const [bad, setBad] = useState("");
  const right = useMemo(() => shuffle(board), [board]);

  const tap = (side: "zh" | "vi", w: Word, e: MouseEvent) => {
    if (done.includes(w[0])) return;
    if (!sel || sel.side === side) return setSel({ side, zh: w[0] });
    const at = pctAt(box.current, e);
    if (sel.zh !== w[0]) {
      setBad(w[0] + side);
      setTimeout(() => setBad(""), 350);
      setSel(null);
      return api.wrong(at);
    }
    speak(w[0]);
    api.hit(10, at);
    const nd = [...done, w[0]];
    setDone(nd);
    setSel(null);
    if (nd.length === board.length) {
      api.hit(20, { x: 50, y: 40 }, true);
      setTimeout(() => {
        setBoard(newBoard(pool, api.level >= 2 ? 5 : 4));
        setDone([]);
      }, 400);
    }
  };

  const cell = (w: Word, side: "zh" | "vi") => {
    const isDone = done.includes(w[0]);
    const isSel = sel?.side === side && sel.zh === w[0];
    const isBad = bad === w[0] + side;
    return (
      <button
        key={w[0] + side}
        type="button"
        disabled={isDone}
        onClick={(e) => tap(side, w, e)}
        className={`min-h-[52px] rounded-xl border-2 px-2 py-1.5 font-semibold transition ${
          isDone ? "border-[#3BB273] bg-[#E3F5E9] opacity-40" : isBad ? "nh-shake border-[#EA0000] bg-[#FDE8E8]" : isSel ? "border-[#E2B14A] bg-[#FFF1C9]" : "border-white/30 bg-white text-[#050349]"
        }`}
      >
        {side === "zh" ? (
          <span className="flex flex-col items-center leading-tight">
            <span className="font-['Noto_Serif_SC',serif] text-[22px] text-[#EA0000]">{w[0]}</span>
            <small className="text-[11px] text-[#5C5E80]">{w[1]}</small>
          </span>
        ) : (
          <span className="text-[13px]">{w[2]}</span>
        )}
      </button>
    );
  };

  return (
    <div ref={box} className="relative grid grid-cols-2 gap-2">
      <div className="flex flex-col gap-2">{board.map((w) => cell(w, "zh"))}</div>
      <div className="flex flex-col gap-2">{right.map((w) => cell(w, "vi"))}</div>
    </div>
  );
}
