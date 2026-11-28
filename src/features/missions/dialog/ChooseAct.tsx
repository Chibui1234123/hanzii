/** Step "choose": pick the right line to say; a wrong pick is answered like a real person (spec §7.5). */
import { useMemo, useState } from "react";
import { shuffle } from "@/lib/helpers";
import { speak } from "@/services/tts";
import { sfx } from "@/services/sfx";
import { MsLine } from "../MsLine";
import { nhBurst, nhFx } from "../fx";
import type { MsStep } from "../data";
import { Task } from "./Act";
import { OPT, OPT_BAD } from "./styles";
import { type Api } from "./types";

/** choose: pick the right line to say (msNext "choose"). */
export function ChooseAct({ s, api, nopy }: { s: Extract<MsStep, { k: "choose" }>; api: Api; nopy: boolean }) {
  const opts = useMemo(() => shuffle(s.opts.slice()), [s]);
  const [removed, setRemoved] = useState<Set<number>>(new Set());
  const [badIdx, setBadIdx] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [mean, setMean] = useState(!!s.showMeaning);

  const pick = (i: number, el: HTMLElement) => {
    if (busy || removed.has(i)) return;
    const o = opts[i];
    speak(o.zh);
    api.bubble("me", o, { mute: true });
    if (o.ok) {
      setBusy(true);
      nhBurst(el);
      sfx("ok");
      api.clearAct();
      api.go(700);
    } else {
      setBusy(true);
      setBadIdx(i);
      api.miss();
      nhFx(el, false);
      sfx("bad");
      api.later(() => {
        if (o.re) api.bubble("npc", o.re);
        api.later(() => {
          if (o.hint) api.note("💡 Thầy Vương: " + o.hint, "hint");
          setRemoved((r) => new Set([...r, i]));
          setBadIdx(null);
          setBusy(false);
        }, 900);
      }, 600);
    }
  };

  return (
    <>
      <Task>
        🎯 {s.task}
        {s.meaning ? (
          <button
            type="button"
            onClick={() => setMean(true)}
            className={`ml-2 border-0 bg-transparent p-0 text-[13px] font-bold ${mean ? "font-semibold text-[#5B5A7A]" : "text-[#1C1A6B]"}`}
          >
            {mean ? `“${s.meaning}”` : "💡 Ý cần nói"}
          </button>
        ) : null}
      </Task>
      <div className="grid gap-2">
        {opts.map((o, i) =>
          removed.has(i) ? null : (
            <div
              key={i}
              role="button"
              tabIndex={busy ? -1 : 0}
              aria-disabled={busy}
              onClick={(e) => pick(i, e.currentTarget)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  pick(i, e.currentTarget);
                }
              }}
              className={`${OPT}${badIdx === i ? OPT_BAD : ""}`}
            >
              <MsLine zh={o.zh} onTap={api.tapped} />
              {!nopy && <small className="text-[14px] text-[#5B5A7A]">{o.py}</small>}
            </div>
          ),
        )}
      </div>
    </>
  );
}
