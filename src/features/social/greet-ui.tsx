/**
 * "Chào bạn mới" card (spec §10.4), only once the learner is inside the campus.
 * 28/11 (phone audit): one card at a time, at most one per minute, hides after
 * 12 s; "Để sau" / timeout skips that newcomer for the session. Phones: full
 * width under the top bar (never over the goals sheet); larger screens: bottom centre.
 */
import { useEffect } from "react";
import { me } from "@/game/engine/state";
import { usePlayer } from "@/stores/player";
import { useUi } from "@/stores/ui";
import { speak } from "@/services/tts";
import { emote } from "@/services/emotes";
import { sendPresence } from "@/services/presence/runtime";
import { onHook } from "@/services/hooks";
import { greetQ, greetDone, greetSkipped, type GreetItem } from "./community";

const SHOW_MS = 12000;
const GAP_MS = 60000;
let lastClosed = 0;
let wait: ReturnType<typeof setTimeout> | null = null;

/** Close the current card (greeted or skipped) and pace the next one. */
function closeCurrent(skip: boolean): void {
  const g = greetQ.shift();
  if (g && skip) greetSkipped.add(g.token);
  lastClosed = Date.now();
  useUi.getState().hideGreet();
  paintGreet();
}

export function paintGreet(): void {
  const g = greetQ[0];
  if (!g) return useUi.getState().hideGreet();
  if (useUi.getState().greetVisible) return; // one at a time
  const left = lastClosed + GAP_MS - Date.now();
  if (left > 0) {
    if (!wait) wait = setTimeout(() => ((wait = null), paintGreet()), left);
    return;
  }
  useUi.getState().setGreet(<GreetCard g={g} />);
}

function GreetCard({ g }: { g: GreetItem }) {
  const award = usePlayer((s) => s.award);
  useEffect(() => {
    const t = setTimeout(() => greetQ[0] === g && closeCurrent(true), SHOW_MS);
    return () => clearTimeout(t);
  }, [g]);
  return (
    <div role="status" className="pointer-events-auto flex w-full items-center gap-2 rounded-2xl border border-[#E3DACB] bg-[rgba(255,248,236,.97)] p-2 pl-3 shadow-xl backdrop-blur">
      <span className="min-w-0 flex-1 text-[13px] font-semibold text-[#14213D] [overflow-wrap:anywhere]">{`🎉 ${g.name} vừa nhập học!`}</span>
      <button
        type="button"
        className="min-h-9 shrink-0 rounded-xl bg-[#EA0000] px-3 text-[12.5px] font-bold text-white pointer-coarse:min-h-10"
        onClick={() => {
          greetDone(g);
          emote(me, "wave");
          speak("你好");
          sendPresence({ a: { k: "wave", t: Date.now() }, gr: { tok: g.token, t: Date.now() } });
          award(`chao:${g.token}`, 2, "chào bạn mới");
          closeCurrent(false);
        }}
      >
        👋 Chào
      </button>
      <button type="button" className="min-h-9 shrink-0 px-1.5 text-[12.5px] font-semibold text-[#8A8FA8] pointer-coarse:min-h-10" onClick={() => closeCurrent(true)}>
        Để sau
      </button>
    </div>
  );
}

/** Mount point + commGreet listener. */
export function GreetHost() {
  const greet = useUi((s) => s.greet);
  const visible = useUi((s) => s.greetVisible);
  const entered = usePlayer((s) => s.entered);
  useEffect(() => onHook("commGreet", () => paintGreet()), []);
  if (!visible || !entered) return null;
  return (
    <div className="pointer-events-none fixed inset-x-3 top-[calc(116px+env(safe-area-inset-top,0px))] z-50 min-[821px]:inset-x-auto min-[821px]:bottom-20 min-[821px]:left-1/2 min-[821px]:top-auto min-[821px]:w-max min-[821px]:max-w-[440px] min-[821px]:-translate-x-1/2">
      {greet}
    </div>
  );
}
