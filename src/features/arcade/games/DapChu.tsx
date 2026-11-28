/**
 * Đập chữ 60 s (spec §13.3): 9 holes (3 × 3), "Đập chữ" + meaning + 🔊.
 * A character pops up every 0,8/0,65/0,53/0,43 s and stays 1,6/1,35/1,1/0,9 s.
 * If the right one is not up: 45 % chance, and always on every 3rd pop-up.
 * Right hit → 10 × multiplier, new target. Wrong hit: −1 heart.
 * The right one going down unhit: streak lost only.
 */
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { speak } from "@/services/tts";
import type { Word } from "@/types/lesson";
import { T } from "../rules";
import { pick, pctAt, type GameProps } from "./types";

interface Mole {
  w: Word;
  until: number;
}

export function DapChu({ pool, api }: GameProps) {
  const box = useRef<HTMLDivElement>(null);
  const [target, setTarget] = useState<Word>(() => pick(pool));
  const [holes, setHoles] = useState<(Mole | null)[]>(() => Array(9).fill(null));
  const tgt = useRef(target);
  const lvl = useRef(api.level);
  tgt.current = target;
  lvl.current = api.level;

  useEffect(() => speak(target[0]), [target]);

  const live = useRef<(Mole | null)[]>(Array(9).fill(null));

  useEffect(() => {
    let next = 0;
    let count = 0;
    const iv = setInterval(() => {
      const now = performance.now();
      const out = live.current.map((m) => {
        if (m && m.until <= now) {
          if (m.w[0] === tgt.current[0]) api.slip();
          return null;
        }
        return m;
      });
      if (now >= next) {
        next = now + T.whackEvery[lvl.current] * 1000;
        const free = out.map((m, i) => (m ? -1 : i)).filter((i) => i >= 0);
        if (free.length) {
          count++;
          const rightUp = out.some((m) => m?.w[0] === tgt.current[0]);
          const others = pool.filter((w) => w[0] !== tgt.current[0]);
          const right = !rightUp && (count % 3 === 0 || Math.random() < 0.45);
          out[pick(free)] = { w: right || !others.length ? tgt.current : pick(others), until: now + T.whackStay[lvl.current] * 1000 };
        }
      }
      live.current = out;
      setHoles(out);
    }, 50);
    return () => clearInterval(iv);
  }, [api.slip, pool]);

  const hit = (i: number, e: MouseEvent) => {
    const m = holes[i];
    if (!m) return;
    const at = pctAt(box.current, e);
    live.current = live.current.map((x, k) => (k === i ? null : x));
    setHoles(live.current);
    if (m.w[0] !== target[0]) return api.wrong(at);
    api.hit(10, at);
    const others = pool.filter((w) => w[0] !== target[0]);
    setTarget(others.length ? pick(others) : target);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-center gap-2 text-white">
        <span className="text-[13px] text-white/80">Đập chữ</span>
        <b className="text-[17px]">{target[2]}</b>
        <button type="button" onClick={() => speak(target[0])} aria-label="Nghe chữ cần đập" className="rounded-full bg-white/20 px-2 py-0.5">
          🔊
        </button>
      </div>
      <div ref={box} className="relative grid grid-cols-3 gap-3 rounded-2xl bg-[#5E8446] p-3">
        {holes.map((m, i) => (
          <button
            key={i}
            type="button"
            onClick={(e) => hit(i, e)}
            aria-label={m ? `Chữ ${m.w[0]}` : "Lỗ trống"}
            className="relative grid h-20 place-items-end overflow-hidden rounded-[50%/40%] bg-[#3B2A1A]"
          >
            <span
              className={`mx-auto mb-1 grid h-14 w-14 place-items-center rounded-full bg-[#FFF8EC] font-['Noto_Serif_SC',serif] text-[26px] text-[#050349] transition-transform duration-150 ${m ? "translate-y-0" : "translate-y-20"}`}
            >
              {m?.w[0] || ""}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
