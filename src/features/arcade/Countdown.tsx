/**
 * Voiced countdown 1 → 2 → 3 → 开始! (spec §13.2): waits for the recordings
 * (max 1,5 s), 0,85 s per beat, play starts when 开始 has been read (max 1,4 s).
 * Shared by the 60-second mode and Thách đấu.
 */
import { useEffect, useState } from "react";
import { preloadTexts, speak } from "@/services/tts";

const BEATS: [string, string][] = [
  ["1", "一"],
  ["2", "二"],
  ["3", "三"],
  ["开始!", "开始"],
];

export function Countdown({ onDone }: { onDone: () => void }) {
  const [i, setI] = useState(-1);

  useEffect(() => {
    let dead = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const wait = Promise.race([preloadTexts(BEATS.map((b) => b[1])), new Promise((r) => setTimeout(r, 1500))]);
    void wait.then(() => {
      BEATS.forEach((b, k) =>
        timers.push(
          setTimeout(() => {
            if (dead) return;
            setI(k);
            if (k < 3) return speak(b[1]);
            let done = false;
            const go = () => {
              if (done || dead) return;
              done = true;
              onDone();
            };
            speak(b[1], 0.9, go);
            timers.push(setTimeout(go, 1400));
          }, k * 850),
        ),
      );
    });
    return () => {
      dead = true;
      timers.forEach(clearTimeout);
    };
  }, [onDone]);

  return (
    <div className="grid min-h-[280px] place-items-center" aria-live="assertive">
      <b key={i} className="animate-[pulse_.85s_ease-out] font-['Noto_Serif_SC',serif] text-[84px] font-bold text-[#EA0000]">
        {i < 0 ? "…" : BEATS[i][0]}
      </b>
    </div>
  );
}
