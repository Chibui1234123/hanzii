/** Thử thách screens: situation quiz and speak (skippable). */
import { useEffect, useMemo, useState } from "react";
import { gtState, gtSave } from "@/stores/gt";
import { ledger } from "@/stores/player";
import { speak } from "@/services/tts";
import { ls } from "@/lib/storage";
import { dstr, shuffle } from "@/lib/helpers";
import { HzP } from "@/features/gt/scene/bits";
import { duoPlain, gtPy, type DuoEx } from "../engine";
import { FootIn } from "./ExIntro";
import { Foot, Opts, PlayBtn, WordCard } from "./atoms";
import { type Ctx } from "./types";

export function ExQuiz({ e, ctx }: { e: DuoEx; ctx: Ctx }) {
  const [q, opts0, why] = e.q!;
  const opts = useMemo(() => shuffle(opts0.slice()), [opts0]);
  const [pick, setPick] = useState<string | null>(null);
  const hz = /đọc/.test(q) && /[一-鿿]/.test(q) ? q.match(/[一-鿿]+/)![0] : "";
  return (
    <>
      <p className="text-[18px] text-[#14163A]">{q}</p>
      {hz ? <PlayBtn zh={hz} small /> : null}
      <Opts
        ctx={ctx}
        opts={opts}
        sel={pick}
        onPick={(o: string) => setPick(o)}
        render={(o: string) =>
          /[一-鿿]/.test(o) ? <HzP t={o} py={gtPy(o)} className="text-[20px]" /> : <span>{o}</span>
        }
      />
      <FootIn ctx={ctx}>
        <Foot
          ctx={ctx}
          can={pick != null}
          onCheck={() => {
            const ok = pick === opts0[0];
            if (ok && !ctx.S.retried.has(e)) {
              const S0 = gtState();
              S0.quiz = S0.quiz || {};
              S0.quiz[ctx.S.n] = S0.quiz[ctx.S.n] || {};
              if (!S0.quiz[ctx.S.n][e.qi!]) {
                S0.quiz[ctx.S.n][e.qi!] = 1;
                gtSave(S0);
              }
            }
            if (/[一-鿿]/.test(opts0[0])) speak(opts0[0].replace(/\(.*\)/, ""));
            ctx.resolve(ok, opts0[0], why);
          }}
        />
      </FootIn>
    </>
  );
}

export interface SRCtor {
  new (): {
    lang: string;
    interimResults: boolean;
    onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
    onerror: (() => void) | null;
    onend: (() => void) | null;
    start(): void;
  };
}

export function ExSpeak({ e, ctx }: { e: DuoEx; ctx: Ctx }) {
  const p = e.p!;
  const SR =
    (window as unknown as { SpeechRecognition?: SRCtor; webkitSpeechRecognition?: SRCtor })
      .SpeechRecognition ||
    (window as unknown as { webkitSpeechRecognition?: SRCtor }).webkitSpeechRecognition;
  const [mic, setMic] = useState<"idle" | "on" | "retry">("idle");
  const [hint, setHint] = useState("");
  useEffect(() => {
    const t = setTimeout(() => speak(p[0]), 150);
    return () => clearTimeout(t);
  }, [p]);
  useEffect(() => {
    if (!SR) setHint("Trình duyệt này chưa nhận giọng nói. Hãy đọc to theo mẫu rồi bấm Tiếp tục.");
  }, [SR]);

  const startRec = () => {
    try {
      const r = new SR!();
      r.lang = "zh-CN";
      r.interimResults = false;
      setMic("on");
      setHint("");
      r.onresult = (ev) => {
        const heard = Array.from(ev.results)
          .map((x) => x[0].transcript)
          .join("");
        const want = duoPlain(p[0]);
        const got = duoPlain(heard);
        const hit = [...want].filter((c) => got.includes(c)).length / Math.max(1, want.length);
        const ok = hit >= 0.6;
        if (ok) {
          const L = ledger();
          L["say:" + p[0] + ":" + dstr()] = 1;
          ls.set("nh:ledger", JSON.stringify(L));
        }
        ctx.resolve(ok, p[0], `Máy nghe ra: ${heard || "(không rõ)"}`);
      };
      r.onerror = () => {
        setHint("Không nghe được. Kiểm tra micro hoặc bấm “Không nói được lúc này”.");
        setMic("retry");
      };
      r.onend = () => {
        setMic((m) => (ctx.S.answered ? m : m === "on" ? "retry" : m));
      };
      r.start();
    } catch {
      setHint("Không mở được micro.");
    }
  };

  return (
    <>
      <WordCard w={p} sent />
      <button
        type="button"
        disabled={!SR}
        onClick={startRec}
        className={`self-center rounded-2xl border-0 px-7 py-4 text-[18px] font-extrabold text-white disabled:opacity-50 ${
          mic === "on" ? "bg-[#C8102E] shadow-[0_5px_0_#8E0B20]" : "bg-[#1C1A6B] shadow-[0_5px_0_#050349]"
        }`}
      >
        {mic === "on" ? "🎙 Đang nghe…" : mic === "retry" ? "🎙 Thử lại" : "🎙 Nhấn để nói"}
      </button>
      {hint ? <p className="text-center text-[13.5px] text-[#6B7085]">{hint}</p> : null}
      <FootIn ctx={ctx}>
        <Foot
          ctx={ctx}
          can={!SR}
          onCheck={() => ctx.advance(true)}
          skipTxt="Không nói được lúc này"
          onSkip={() => ctx.advance(true)}
        />
      </FootIn>
    </>
  );
}
