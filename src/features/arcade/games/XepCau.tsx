/**
 * Xếp câu 60 s (spec §13.3): "Chạm các từ theo đúng thứ tự" + Vietnamese
 * meaning; shuffled word tiles. Each right tile is read aloud; a finished
 * sentence is read whole and scores 10 + 4 × tiles (× multiplier). Other
 * correct word orders listed in the data are accepted. A wrong tile: −1 heart,
 * the sentence continues.
 */
import { useMemo, useRef, useState, type MouseEvent } from "react";
import { SENTENCES } from "@/data/games-data";
import { shuffle } from "@/lib/helpers";
import { speak } from "@/services/tts";
import { pick, pctAt, type GameProps } from "./types";

type S = [string[], string, string[]?];

export function XepCau({ api, cl, pool }: GameProps) {
  const box = useRef<HTMLDivElement>(null);
  const list = SENTENCES[cl] || SENTENCES[1];
  const [s, setS] = useState<S>(() => pick(list));
  const [used, setUsed] = useState<number[]>([]);
  const [bad, setBad] = useState(-1);
  const tiles = useMemo(() => shuffle(s[0].map((t, i) => ({ t, i }))), [s]);
  const py = useMemo(() => new Map(pool.map((w) => [w[0], w[1]])), [pool]);
  const targets = [s[0].join(""), ...(s[2] || [])];
  const built = used.map((k) => tiles[k].t).join("");

  const tap = (k: number, e: MouseEvent) => {
    if (used.includes(k)) return;
    const cand = built + tiles[k].t;
    const at = pctAt(box.current, e);
    if (!targets.some((x) => x.startsWith(cand))) {
      setBad(k);
      setTimeout(() => setBad(-1), 350);
      return api.wrong(at);
    }
    const nu = [...used, k];
    setUsed(nu);
    if (nu.length < tiles.length) return speak(tiles[k].t);
    speak(cand);
    api.hit(10 + 4 * tiles.length, at);
    setTimeout(() => {
      setS(pick(list));
      setUsed([]);
    }, 700);
  };

  return (
    <div ref={box} className="relative space-y-3 text-center">
      <p className="text-[13px] text-white/80">Chạm các từ theo đúng thứ tự</p>
      <b className="block text-[17px] text-white">{s[1]}</b>
      <div className="flex min-h-[60px] flex-wrap items-center justify-center gap-1.5 rounded-xl bg-white/10 p-2 font-['Noto_Serif_SC',serif] text-[24px] text-[#FFE7A8]">
        {used.map((k) => (
          <span key={k}>{tiles[k].t}</span>
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {tiles.map((x, k) => (
          <button
            key={k}
            type="button"
            disabled={used.includes(k)}
            onClick={(e) => tap(k, e)}
            className={`min-h-[52px] rounded-xl px-3 py-1 text-[#050349] shadow-[0_3px_0_#C9CCE0] disabled:opacity-25 ${bad === k ? "nh-shake bg-[#FDE8E8]" : "bg-[#FFF8EC]"}`}
          >
            <span className="block font-['Noto_Serif_SC',serif] text-[22px] leading-tight">{x.t}</span>
            {py.get(x.t) && <small className="block text-[11px] text-[#5C5E80]">{py.get(x.t)}</small>}
          </button>
        ))}
      </div>
    </div>
  );
}
