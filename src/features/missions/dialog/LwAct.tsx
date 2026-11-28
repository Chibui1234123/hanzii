/** Step "lw": listen and pick the word by meaning. */
import { useEffect, useMemo, useRef, useState } from "react";
import { shuffle } from "@/lib/helpers";
import { speak } from "@/services/tts";
import { sfx } from "@/services/sfx";
import { callHook } from "@/services/hooks";
import { nhFx } from "../fx";
import type { MsStep } from "../data";
import { Task } from "./Act";
import { OPT, OPT_BAD, OPT_HINT, PLAY_SM } from "./styles";
import { type Api } from "./types";

/** lw: nghe và chọn chữ theo nghĩa (msNext "lw"). */
export function LwAct({ s, api }: { s: Extract<MsStep, { k: "lw" }>; api: Api }) {
  const opts = useMemo(
    () => shuffle([s.w, ...shuffle(s.pool.filter((x) => x[0] !== s.w[0])).slice(0, 2)]),
    [s],
  );
  const [bad, setBad] = useState<Set<number>>(new Set());
  const [miss, setMiss] = useState(0);
  const [done, setDone] = useState(false);
  const spoke = useRef(false);
  useEffect(() => {
    if (spoke.current) return;
    spoke.current = true;
    api.later(() => speak(s.w[0]), 200);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (i: number, el: HTMLElement) => {
    if (done || bad.has(i)) return;
    const o = opts[i];
    callHook("wmHit", [s.w[0]], o === s.w);
    if (o === s.w) {
      setDone(true);
      nhFx(el, true);
      sfx("ok");
      api.listenHit();
      callHook("gmCardOwn", s.w[0]);
      api.chip(s.w);
      api.clearAct();
      api.go(500);
    } else {
      const nm = miss + 1;
      setMiss(nm);
      api.miss();
      nhFx(el, false);
      sfx("bad");
      setBad(new Set([...bad, i]));
      speak(s.w[0]);
    }
  };

  return (
    <>
      <Task>🎧 Nghe và chọn chữ nghĩa là “{s.w[2]}”</Task>
      <button type="button" aria-label="Nghe lại" onClick={() => speak(s.w[0])} className={PLAY_SM}>
        🔊
      </button>
      <div className="grid grid-cols-3 gap-2">
        {opts.map((o, i) => (
          <button
            key={i}
            type="button"
            disabled={done || bad.has(i)}
            onClick={(e) => pick(i, e.currentTarget)}
            className={`${OPT} items-center text-[20px] font-extrabold${bad.has(i) ? OPT_BAD : ""}${miss >= 2 && o === s.w ? OPT_HINT : ""}`}
          >
            <span className="font-['Noto_Serif_SC',serif]" lang="zh-CN">
              {o[0]}
            </span>
          </button>
        ))}
      </div>
    </>
  );
}
