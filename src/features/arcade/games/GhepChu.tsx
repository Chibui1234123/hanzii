/**
 * Ghép chữ 60 s (spec §13.3): "Ghép thành chữ có nghĩa" + meaning + pinyin,
 * [ ] + [ ] = ?, 6 parts (2 right + 4 decoys). Pick the 2 right parts in any
 * order → 15 × multiplier, show and read the character. Wrong pair or the
 * question timer (8/7/6/5 s by speed level) running out: −1 heart.
 */
import { useEffect, useRef, useState } from "react";
import { BUILD_CH, PARTS } from "@/data/games-data";
import { shuffle } from "@/lib/helpers";
import { speak } from "@/services/tts";
import { T } from "../rules";
import { pick, type GameProps } from "./types";

type Q = { ch: (typeof BUILD_CH)[number]; tiles: string[] };

function newQ(): Q {
  const ch = pick(BUILD_CH);
  const decoys = shuffle(PARTS.filter((p) => p !== ch[3] && p !== ch[4])).slice(0, 4);
  return { ch, tiles: shuffle([ch[3], ch[4], ...decoys]) };
}

export function GhepChu({ api }: GameProps) {
  const [q, setQ] = useState<Q>(newQ);
  const [picked, setPicked] = useState<number[]>([]);
  const [shown, setShown] = useState<"" | "ok" | "bad">("");
  const [left, setLeft] = useState(T.ghepQuestion[api.level]);
  const limit = useRef(T.ghepQuestion[api.level]);

  const next = () => {
    limit.current = T.ghepQuestion[api.level];
    setLeft(limit.current);
    setQ(newQ());
    setPicked([]);
    setShown("");
  };

  useEffect(() => {
    if (shown) return;
    const t0 = performance.now();
    const iv = setInterval(() => {
      const l = limit.current - (performance.now() - t0) / 1000;
      setLeft(Math.max(0, l));
      if (l <= 0) {
        clearInterval(iv);
        api.wrong();
        setShown("bad");
        setTimeout(next, 600);
      }
    }, 100);
    return () => clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, shown]);

  const tap = (i: number) => {
    if (shown || picked.includes(i)) return;
    const p = [...picked, i];
    setPicked(p);
    if (p.length < 2) return;
    const a = q.tiles[p[0]];
    const b = q.tiles[p[1]];
    const ok = (a === q.ch[3] && b === q.ch[4]) || (a === q.ch[4] && b === q.ch[3]);
    if (ok) {
      api.hit(15, { x: 50, y: 30 });
      speak(q.ch[0]);
    } else api.wrong({ x: 50, y: 30 });
    setShown(ok ? "ok" : "bad");
    setTimeout(next, ok ? 700 : 600);
  };

  const slot = (k: number) => (picked[k] != null ? q.tiles[picked[k]] : "");
  return (
    <div className="space-y-3 text-center">
      <p className="text-[13px] text-white/80">Ghép thành chữ có nghĩa</p>
      <b className="block text-[18px] text-white">
        {q.ch[2]} <span className="font-normal text-[#FFE7A8]">({q.ch[1]})</span>
      </b>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/15">
        <i className="block h-full bg-[#E2B14A]" style={{ width: `${(left / limit.current) * 100}%` }} />
      </div>
      <div className="flex items-center justify-center gap-2 font-['Noto_Serif_SC',serif] text-[30px] text-[#050349]">
        {[0, 1].map((k) => (
          <span key={k} className="grid h-14 w-14 place-items-center rounded-xl border-2 border-dashed border-white/50 bg-white">
            {slot(k)}
          </span>
        ))}
        <span className="text-white">=</span>
        <span className={`grid h-14 w-14 place-items-center rounded-xl ${shown === "ok" ? "bg-[#E3F5E9]" : shown === "bad" ? "nh-shake bg-[#FDE8E8]" : "bg-white/20"}`}>
          {shown === "ok" ? q.ch[0] : "?"}
        </span>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {q.tiles.map((t, i) => (
          <button
            key={i}
            type="button"
            disabled={picked.includes(i) || !!shown}
            onClick={() => tap(i)}
            className="h-14 w-14 rounded-xl bg-[#FFF8EC] font-['Noto_Serif_SC',serif] text-[26px] text-[#050349] shadow-[0_3px_0_#C9CCE0] disabled:opacity-30"
          >
            {t}
          </button>
        ))}
      </div>
    </div>
  );
}
