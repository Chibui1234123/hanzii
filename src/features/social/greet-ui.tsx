/** "Chào bạn mới" card (spec §10.4): shown bottom-centre, only once the learner is inside the campus. */
import { useEffect } from "react";
import { me } from "@/game/engine/state";
import { usePlayer } from "@/stores/player";
import { useUi } from "@/stores/ui";
import { speak } from "@/services/tts";
import { emote } from "@/services/emotes";
import { sendPresence } from "@/services/presence/runtime";
import { onHook } from "@/services/hooks";
import { greetQ, greetDone, type GreetItem } from "./community";

export function paintGreet(): void {
  const g = greetQ[0];
  if (!g) {
    useUi.getState().hideGreet();
    return;
  }
  useUi.getState().setGreet(<GreetCard g={g} />);
}

function GreetCard({ g }: { g: GreetItem }) {
  const award = usePlayer((s) => s.award);
  useEffect(() => {
    const t = setTimeout(() => {
      if (greetQ[0] === g) {
        greetQ.shift();
        paintGreet();
      }
    }, 25000);
    return () => clearTimeout(t);
  }, [g]);
  return (
    <div className="pointer-events-auto flex items-center gap-2 rounded-2xl border border-[#E4E5F0] bg-white p-2.5 pl-3.5 shadow-xl">
      <span className="text-[13px] font-semibold text-[#14213D]">{`🎉 ${g.name} vừa nhập học!`}</span>
      <button
        type="button"
        className="rounded-xl bg-[#EA0000] px-3 py-1.5 text-[12.5px] font-bold text-white"
        onClick={() => {
          greetDone(g);
          greetQ.shift();
          emote(me, "wave");
          speak("你好");
          sendPresence({ a: { k: "wave", t: Date.now() }, gr: { tok: g.token, t: Date.now() } });
          award(`chao:${g.token}`, 2, "chào bạn mới");
          paintGreet();
        }}
      >
        👋 Chào bạn mới
      </button>
      <button
        type="button"
        className="text-[12.5px] font-semibold text-[#8A8FA8]"
        onClick={() => {
          greetQ.shift();
          paintGreet();
        }}
      >
        Để sau
      </button>
    </div>
  );
}

/** Mount point: renders ui.greet card bottom-center + wires commGreet listener. */
export function GreetHost() {
  const greet = useUi((s) => s.greet);
  const visible = useUi((s) => s.greetVisible);
  const entered = usePlayer((s) => s.entered);
  useEffect(() => onHook("commGreet", () => paintGreet()), []);
  if (!visible || !entered) return null;
  return <div className="pointer-events-none fixed bottom-20 left-1/2 z-50 -translate-x-1/2">{greet}</div>;
}
