/**
 * Bóng bay chữ 60 s (spec §13.3): "Bấm quả bóng có chữ" + meaning + 🔊.
 * Coloured balloons with characters rise from the bottom and sway. A new
 * balloon every 1,05/0,9/0,75/0,6 s, speed (48 + 26 × level) ± 15 %. If no
 * right balloon is on screen the next one is right, otherwise 35 %.
 * Right balloon → pop, 10 × multiplier, new target. Wrong balloon: −1 heart.
 * The right balloon flying away: streak lost only.
 */
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { speak } from "@/services/tts";
import type { Word } from "@/types/lesson";
import { T, balloonSpeed } from "../rules";
import { pick, pctAt, type GameProps } from "./types";

interface Ball {
  id: number;
  w: Word;
  x: number;
  y: number;
  v: number;
  col: string;
}

const COLS = ["#EA0000", "#E2B14A", "#2E7D4F", "#1F5FB0", "#7A4FA0", "#F97316"];
const H = 340;

export function BongBay({ pool, api }: GameProps) {
  const box = useRef<HTMLDivElement>(null);
  const [target, setTarget] = useState<Word>(() => pick(pool));
  const balls = useRef<Ball[]>([]);
  const tgt = useRef(target);
  const lvl = useRef(api.level);
  const [, frame] = useState(0);
  tgt.current = target;
  lvl.current = api.level;

  useEffect(() => speak(target[0]), [target]);

  useEffect(() => {
    let id = 0;
    let last = performance.now();
    let spawn = 0;
    let raf = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      spawn -= dt;
      if (spawn <= 0) {
        spawn = T.balloonEvery[lvl.current];
        const hasRight = balls.current.some((b) => b.w[0] === tgt.current[0]);
        const right = !hasRight || Math.random() < 0.35;
        const others = pool.filter((w) => w[0] !== tgt.current[0]);
        balls.current.push({ id: ++id, w: right || !others.length ? tgt.current : pick(others), x: 8 + Math.random() * 84, y: H + 40, v: balloonSpeed(lvl.current), col: pick(COLS) });
      }
      balls.current.forEach((b) => (b.y -= b.v * dt));
      const gone = balls.current.filter((b) => b.y < -70);
      if (gone.some((b) => b.w[0] === tgt.current[0])) api.slip();
      balls.current = balls.current.filter((b) => b.y >= -70);
      frame((n) => n + 1);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [api.slip, pool]);

  const tap = (b: Ball, e: MouseEvent) => {
    const at = pctAt(box.current, e);
    balls.current = balls.current.filter((x) => x.id !== b.id);
    if (b.w[0] !== target[0]) return api.wrong(at);
    api.hit(10, at);
    const others = pool.filter((w) => w[0] !== target[0]);
    setTarget(others.length ? pick(others) : target);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-center gap-2 text-white">
        <span className="text-[13px] text-white/80">Bấm quả bóng có chữ</span>
        <b className="text-[17px]">{target[2]}</b>
        <button type="button" onClick={() => speak(target[0])} aria-label="Nghe chữ cần tìm" className="rounded-full bg-white/20 px-2 py-0.5">
          🔊
        </button>
      </div>
      <div ref={box} className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-[#8FD3FF] to-[#E7F6FF]" style={{ height: H }}>
        {balls.current.map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={(e) => tap(b, e)}
            className="absolute grid h-[58px] w-[50px] -translate-x-1/2 place-items-center rounded-[50%_50%_45%_45%] font-['Noto_Serif_SC',serif] text-[22px] text-white shadow-[inset_-6px_-8px_0_rgba(0,0,0,.15)]"
            style={{ left: `${b.x}%`, top: b.y, background: b.col, animation: "nhSway 1.6s ease-in-out infinite" }}
          >
            {b.w[0]}
          </button>
        ))}
      </div>
    </div>
  );
}
