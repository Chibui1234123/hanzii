/** Step "pay": drag bills to the counter. */
import { useState } from "react";
import { speak } from "@/services/tts";
import { sfx } from "@/services/sfx";
import { msNumZh } from "../core";
import type { MsStep } from "../data";
import { Task } from "./Act";
import { BILL_COL, CHECK } from "./styles";
import { type Api } from "./types";

/** pay: drag bills to the counter (msNext "pay"). */
export function PayAct({ s, api }: { s: Extract<MsStep, { k: "pay" }>; api: Api }) {
  const [tray, setTray] = useState<number[]>([]);
  const [paid, setPaid] = useState(false);
  const sum = tray.reduce((a, i) => a + s.wallet[i], 0);

  const tog = (i: number) => {
    if (paid) return;
    speak(msNumZh(s.wallet[i])[0] + "块");
    setTray((t) => (t.includes(i) ? t.filter((x) => x !== i) : [...t, i]));
  };

  const Bill = ({ i }: { i: number }) => {
    const v = s.wallet[i];
    return (
      <button
        type="button"
        onClick={() => tog(i)}
        className={`flex items-baseline justify-center gap-1 rounded-lg border-2 border-b-4 border-black/15 px-2 py-2 font-bold text-white ${v === 1 ? "w-12 rounded-3xl" : "w-[72px]"}`}
        style={{ background: BILL_COL[v] || "#5B5A7A" }}
      >
        <b className="text-[20px]">{v}</b>
        <small className="text-[12px] opacity-90">元</small>
      </button>
    );
  };

  const pay = () => {
    setPaid(true);
    api.bubble("me", { zh: "给您。", py: "Gěi nín.", vi: "Gửi chị." }, { mute: true });
    speak("给您");
    api.clearAct();
    api.later(() => {
      const ch = sum - s.price;
      if (!ch) {
        sfx("combo");
        api.bubble("npc", { zh: "正好，谢谢！", py: "Zhènghǎo, xièxie!", vi: "Vừa đủ, cảm ơn chị!" });
      } else {
        const [z, p] = msNumZh(ch);
        api.bubble("npc", { zh: `找您${z}块，谢谢！`, py: `Zhǎo nín ${p} kuài, xièxie!`, vi: `Gửi lại chị ${ch} tệ, cảm ơn chị!` });
        if (ch >= 20)
          api.note("💡 Thầy Vương: Trả dư khá nhiều đấy. Lần sau thử đưa vừa đủ 56 tệ: 50 + 5 + 1.", "hint");
      }
      api.go(1300);
    }, 600);
  };

  return (
    <>
      <Task>🎯 {s.task}</Task>
      <div
        className="flex min-h-[62px] flex-wrap items-center justify-center gap-2 rounded-[14px] p-1.5"
        style={{ background: "repeating-linear-gradient(45deg,rgba(168,112,74,.15) 0 10px,rgba(168,112,74,.08) 10px 20px)" }}
      >
        {tray.map((i) => (
          <Bill key={i} i={i} />
        ))}
      </div>
      <p className="m-0 text-center font-bold text-[#3D3E5C]">
        {sum ? `Đã lấy ${sum} tệ` + (sum < s.price ? "" : " ✓") : "Chạm tờ tiền để đặt lên quầy"}
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        {s.wallet.map((_v, i) => (tray.includes(i) ? null : <Bill key={i} i={i} />))}
      </div>
      <button type="button" disabled={sum < s.price || paid} onClick={pay} className={CHECK}>
        Trả tiền
      </button>
    </>
  );
}
