/**
 * One 60-second run (spec §13.2): timer, score, multiplier from the streak,
 * 3 hearts, speed level every 15 s, banner "Chuỗi n! xm", floating points.
 * Games call `hit`, `wrong` (−1 heart) or `slip` (target missed: streak only).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { sfx } from "@/services/sfx";
import { ARC_DUR, ARC_LIVES, mult, speedLevel } from "./rules";

export interface Float {
  id: number;
  txt: string;
  x: number;
  y: number;
}

export interface RunState {
  sec: number;
  score: number;
  streak: number;
  best: number;
  correct: number;
  lives: number;
  banner: string;
  shake: number;
  floats: Float[];
  over: "" | "time" | "lives";
}

export interface RunApi {
  /** correct answer: base × multiplier; `bonus` = no streak change (board-clear bonus) */
  hit(base: number, at?: { x: number; y: number }, bonus?: boolean): void;
  wrong(at?: { x: number; y: number }): void;
  slip(): void;
  level: number;
}

const S0: RunState = { sec: 0, score: 0, streak: 0, best: 0, correct: 0, lives: ARC_LIVES, banner: "", shake: 0, floats: [], over: "" };

export function useArcRun(running: boolean): { st: RunState; api: RunApi } {
  const [st, setSt] = useState<RunState>(S0);
  const t0 = useRef(0);
  const fid = useRef(0);

  useEffect(() => {
    if (!running) return;
    t0.current = performance.now();
    const iv = setInterval(() => {
      setSt((s) => {
        if (s.over) return s;
        const sec = (performance.now() - t0.current) / 1000;
        return sec >= ARC_DUR ? { ...s, sec: ARC_DUR, over: "time" } : { ...s, sec };
      });
    }, 100);
    return () => clearInterval(iv);
  }, [running]);

  const float = (s: RunState, txt: string, at?: { x: number; y: number }): Float[] => {
    const f = { id: ++fid.current, txt, x: at?.x ?? 50, y: at?.y ?? 50 };
    setTimeout(() => setSt((x) => ({ ...x, floats: x.floats.filter((q) => q.id !== f.id) })), 900);
    return [...s.floats.slice(-6), f];
  };

  const hit = useCallback((base: number, at?: { x: number; y: number }, bonus?: boolean) => {
    setSt((s) => {
      if (s.over) return s;
      const m = mult(s.streak);
      const pts = base * m;
      if (bonus) return { ...s, score: s.score + pts, floats: float(s, "+" + pts, at) };
      const streak = s.streak + 1;
      sfx(streak >= 3 ? "combo" : "ok");
      const banner = streak % 3 === 0 ? `Chuỗi ${streak}! x${mult(streak)}` : s.banner;
      return { ...s, score: s.score + pts, streak, best: Math.max(s.best, streak), correct: s.correct + 1, banner, floats: float(s, "+" + pts, at) };
    });
  }, []);

  const wrong = useCallback((at?: { x: number; y: number }) => {
    setSt((s) => {
      if (s.over) return s;
      sfx("bad");
      const lives = s.lives - 1;
      return { ...s, streak: 0, lives, shake: s.shake + 1, banner: "", floats: float(s, "−1 ♥", at), over: lives <= 0 ? "lives" : "" };
    });
  }, []);

  const slip = useCallback(() => setSt((s) => (s.over ? s : { ...s, streak: 0, banner: "" })), []);

  useEffect(() => {
    if (!st.banner) return;
    const t = setTimeout(() => setSt((s) => ({ ...s, banner: "" })), 1100);
    return () => clearTimeout(t);
  }, [st.banner]);

  const level = speedLevel(st.sec);
  const api = useMemo(() => ({ hit, wrong, slip, level }), [hit, wrong, slip, level]);
  return { st, api };
}
