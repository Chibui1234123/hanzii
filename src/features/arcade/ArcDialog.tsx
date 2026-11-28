/** Arcade dialog body (dark box): lobby ↔ 60 s run ↔ practice ↔ wheel (spec §13). */
import { useState } from "react";
import { me } from "@/game/engine/state";
import { GameDialog } from "@/features/games/Games";
import { arcClasses, type ArcId } from "./data";
import { Lobby } from "./Lobby";
import { Play60 } from "./Play60";
import { Wheel } from "./Wheel";

type View = "lobby" | "play" | "practice" | "wheel";

export function ArcDialog({ id, start = "lobby" }: { id: ArcId | "quay"; start?: View }) {
  const [view, setView] = useState<View>(id === "quay" ? "wheel" : start);
  const classes = arcClasses();
  const [cl, setCl] = useState(classes.includes(me.cl || 1) ? me.cl || 1 : classes[0] || 1);
  const back = () => setView(id === "quay" ? "wheel" : "lobby");

  return (
    <div className="-m-4 min-h-[420px] rounded-b-2xl bg-[#14134A] p-4">
      {view !== "lobby" && id !== "quay" && (
        <button type="button" onClick={back} className="mb-2 text-[13px] font-semibold text-white/80 underline">
          ← Về gian
        </button>
      )}
      {view === "wheel" && <Wheel />}
      {id !== "quay" && view === "lobby" && (
        <Lobby id={id} cl={cl} setCl={setCl} onPlay={() => setView("play")} onPractice={() => setView("practice")} onWheel={() => setView("wheel")} />
      )}
      {id !== "quay" && view === "play" && <Play60 id={id} cl={cl} onBack={back} onWheel={() => setView("wheel")} />}
      {id !== "quay" && view === "practice" && (
        <div className="rounded-xl bg-white p-3">
          <GameDialog id={id} />
        </div>
      )}
    </div>
  );
}
