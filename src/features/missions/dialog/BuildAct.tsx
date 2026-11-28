/** Step "build": arrange word tiles into the sentence. */
import { useMemo, useState } from "react";
import { shuffle } from "@/lib/helpers";
import { speak } from "@/services/tts";
import { sfx } from "@/services/sfx";
import { gtPy } from "../core";
import type { MsStep } from "../data";
import { Task } from "./Act";
import { CHECK, TILE } from "./styles";
import { type Api } from "./types";

/** build: arrange word tiles into the sentence (msNext "build"). */
export function BuildAct({ s, api }: { s: Extract<MsStep, { k: "build" }>; api: Api }) {
  const bank = useMemo(() => shuffle([...s.ans, ...s.extra]), [s]);
  const [picked, setPicked] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);

  const TileBtn = ({ i, ghost }: { i: number; ghost?: boolean }) => (
    <button
      type="button"
      disabled={busy}
      onClick={() => {
        if (busy) return;
        if (!ghost) speak(bank[i]);
        setPicked((p) => (ghost ? p.filter((x) => x !== i) : [...p, i]));
      }}
      className={TILE}
    >
      <span lang="zh-CN">{bank[i]}</span>
      {gtPy(bank[i]) ? <small className="font-['Be_Vietnam_Pro',sans-serif] text-[12px] font-medium text-[#5B5A7A]">{gtPy(bank[i])}</small> : null}
    </button>
  );

  const check = () => {
    const chosen = picked.map((i) => bank[i]);
    const ok = chosen.join("") === s.ans.join("");
    const L = { zh: chosen.join("") + s.end, py: ok ? s.py : "", vi: ok ? s.vi : "" };
    if (ok) {
      speak(L.zh);
      api.bubble("me", L, { mute: true });
      sfx("ok");
      api.clearAct();
      api.go(700);
    } else {
      api.miss();
      sfx("bad");
      api.bubble("me", { zh: L.zh, py: "…" }, { mute: true });
      setBusy(true);
      api.later(() => {
        api.bubble("npc", { zh: "啊？不好意思……", py: "Á? Bù hǎoyìsi…", vi: "Hả? Xin lỗi, em chưa hiểu…" });
        api.later(() => api.note("💡 Thầy Vương: " + s.hint, "hint"), 800);
        setPicked([]);
        setBusy(false);
      }, 500);
    }
  };

  return (
    <>
      <Task>🎯 {s.task}</Task>
      <div className="flex min-h-[64px] flex-wrap content-start items-start gap-2 border-b-2 border-dashed border-[#E4E5F0] py-2">
        {picked.map((i) => (
          <TileBtn key={i} i={i} ghost />
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-2 pt-2">
        {bank.map((z, i) =>
          picked.includes(i) ? (
            <span key={i} className="inline-flex flex-col items-center rounded-2xl bg-[#E4E5F0] px-3.5 py-1.5 font-['Noto_Serif_SC',serif] text-[22px] leading-tight text-transparent" aria-hidden>
              {z}
              {gtPy(z) ? <small className="text-[12px]">{gtPy(z)}</small> : null}
            </span>
          ) : (
            <TileBtn key={i} i={i} />
          ),
        )}
      </div>
      <button type="button" disabled={!picked.length || busy} onClick={check} className={CHECK}>
        Nói câu này
      </button>
    </>
  );
}
