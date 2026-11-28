/** Step "say": speak the line (skippable). */
import { useEffect, useMemo, useRef, useState } from "react";
import { speak } from "@/services/tts";
import { MsLine } from "../MsLine";
import { duoPlain } from "../core";
import type { MsStep } from "../data";
import { Task } from "./Act";
import { SKIP } from "./styles";
import { type Api, speechRecog } from "./types";

/** say: speak the line (SpeechRecognition when available) (msNext "say"). */
export function SayAct({ s, api, nopy }: { s: Extract<MsStep, { k: "say" }>; api: Api; nopy: boolean }) {
  const SR = useMemo(speechRecog, []);
  const [mic, setMic] = useState<"idle" | "on" | "retry" | "nosr">(SR ? "idle" : "nosr");
  const done = useRef(false);
  const once = useRef(false);
  useEffect(() => {
    if (once.current) return;
    once.current = true;
    speak(s.zh);
  }, [s.zh]);

  const fin = (heard: string) => {
    if (done.current) return;
    done.current = true;
    api.bubble("me", s, { mute: true });
    if (heard) api.note(`Máy nghe ra: ${heard}`, "tip");
    api.clearAct();
    api.go(700);
  };

  const micGo = () => {
    try {
      const r = new SR!();
      r.lang = "zh-CN";
      setMic("on");
      r.onresult = (ev) => {
        const h = Array.from(ev.results)
          .map((x) => x[0].transcript)
          .join("");
        const want = duoPlain(s.zh);
        const hit = [...want].filter((c) => h.includes(c)).length / want.length;
        if (hit >= 0.5) {
          api.spoke();
          fin(h);
        } else {
          setMic("retry");
          api.note(`Máy nghe ra: ${h || "(không rõ)"} – thử lại hoặc bấm “Tôi đã nói to”`, "tip");
        }
      };
      r.onerror = () => setMic("retry");
      r.onend = () => setMic((m) => (m === "on" ? "idle" : m));
      r.start();
    } catch {
      /* SR unavailable */
    }
  };

  return (
    <>
      <Task>🎯 {s.task}</Task>
      <div className="self-center rounded-2xl border-2 border-[#E4E5F0] px-[18px] py-2 text-center">
        <MsLine zh={s.zh} onTap={api.tapped} />
        {!nopy && <div className="text-[14px] text-[#5B5A7A]">{s.py}</div>}
      </div>
      <div className="flex flex-wrap justify-center gap-2.5">
        <button
          type="button"
          disabled={mic === "nosr"}
          onClick={micGo}
          className={`rounded-2xl px-6 py-4 text-[15px] font-extrabold text-white shadow-[0_5px_0_#050349] disabled:opacity-50 ${mic === "on" ? "bg-[#C8102E] shadow-[0_5px_0_#7A0A1E]" : "bg-[#1C1A6B]"}`}
        >
          {mic === "nosr" ? "🎙 Trình duyệt chưa hỗ trợ" : mic === "on" ? "🎙 Đang nghe…" : mic === "retry" ? "🎙 Thử lại" : "🎙 Nhấn để nói"}
        </button>
        <button
          type="button"
          onClick={() => {
            speak(s.zh);
            fin("");
          }}
          className={SKIP}
        >
          Tôi đã nói to ✓
        </button>
      </div>
    </>
  );
}
