/**
 * Duel countdown (spec §13.5): voiced 1 → 2 → 3 → 开始 on the shared start
 * time `S.t0`, so both players start together; the game starts at t0.
 */
import { useEffect, useState } from "react";
import { speak, preloadTexts } from "@/services/tts";
import type { TdState } from "./state";

const BEATS: [string, string][] = [
  ["1", "一"],
  ["2", "二"],
  ["3", "三"],
  ["开始!", "开始"],
];
const BEAT_MS = 850;

export function TdCountdown({ S, onStart }: { S: TdState; onStart: (S: TdState) => void }) {
  const [i, setI] = useState(-1);
  useEffect(() => {
    void preloadTexts(BEATS.map((b) => b[1]));
    const t0 = S.t0 || Date.now();
    const timers = BEATS.map((b, k) => {
      const at = t0 - (BEATS.length - k) * BEAT_MS - Date.now();
      return setTimeout(() => {
        setI(k);
        speak(b[1]);
      }, Math.max(0, at));
    });
    timers.push(setTimeout(() => onStart(S), Math.max(0, t0 - Date.now())));
    return () => timers.forEach(clearTimeout);
  }, [S, onStart]);
  return (
    <div aria-live="assertive">
      <div className="py-6 text-center font-['Noto_Serif_SC',serif] text-6xl font-bold text-[#EA0000]">{i < 0 ? "…" : BEATS[i][0]}</div>
      <p className="text-center text-[13px] text-[#5B5A7A]">Chuẩn bị…</p>
    </div>
  );
}
