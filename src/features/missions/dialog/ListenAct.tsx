/** Step "listen": blurred bubble until the right answer. */
import { useEffect, useRef, useState } from "react";
import { speak } from "@/services/tts";
import { sfx } from "@/services/sfx";
import { nhBurst, nhFx } from "../fx";
import type { MsStep } from "../data";
import { Task } from "./Act";
import { OPT, OPT_BAD, PLAY_SM } from "./styles";
import { type Api } from "./types";

/** listen: blurred bubble until the right answer (msNext "listen"). */
export function ListenAct({ s, api }: { s: Extract<MsStep, { k: "listen" }>; api: Api }) {
  const [bad, setBad] = useState<Set<number>>(new Set());
  const [done, setDone] = useState(false);
  const bub = useRef(-1);
  useEffect(() => {
    if (bub.current >= 0) return;
    bub.current = api.bubble("npc", { zh: s.zh, py: s.py, vi: s.vi }, { hidden: true });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (i: number, el: HTMLElement) => {
    if (done || bad.has(i)) return;
    const o = s.opts[i];
    if (o === s.ans) {
      setDone(true);
      nhBurst(el);
      sfx("ok");
      api.reveal(bub.current);
      api.listenOk();
      api.clearAct();
      api.go(900);
    } else {
      api.miss();
      sfx("bad");
      nhFx(el, false);
      setBad(new Set([...bad, i]));
      speak(s.zh);
      api.note("💡 Thầy Vương: " + s.hint, "hint");
    }
  };

  return (
    <>
      <Task>🎯 {s.task}</Task>
      <button type="button" aria-label="Nghe lại" onClick={() => speak(s.zh)} className={PLAY_SM}>
        🔊
      </button>
      <div className="grid grid-cols-3 gap-2">
        {s.opts.map((o, i) => (
          <button
            key={i}
            type="button"
            disabled={done || bad.has(i)}
            onClick={(e) => pick(i, e.currentTarget)}
            className={`${OPT} items-center text-[20px] font-extrabold${bad.has(i) ? OPT_BAD : ""}`}
          >
            {o} 块
          </button>
        ))}
      </div>
    </>
  );
}
