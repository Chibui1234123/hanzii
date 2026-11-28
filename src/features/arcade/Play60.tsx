/** A 60-second run: voiced countdown → game with HUD → end screen (spec §13.2). */
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { callHook } from "@/services/hooks";
import type { HvDoc } from "@/features/social/community/types";
import { arcPool, type ArcId } from "./data";
import { useArcRun } from "./useArcRun";
import { Countdown } from "./Countdown";
import { RunHud, Floats } from "./RunHud";
import { EndScreen } from "./EndScreen";
import { finishRun, type RunResult } from "./rewards";
import { weekHolder } from "./store";
import type { GameProps } from "./games/types";
import { NoiTu } from "./games/NoiTu";
import { GhepChu } from "./games/GhepChu";
import { XepCau } from "./games/XepCau";
import { NgheThanh } from "./games/NgheThanh";
import { BongBay } from "./games/BongBay";
import { DapChu } from "./games/DapChu";

const GAME: Record<ArcId, ComponentType<GameProps>> = { g1: NoiTu, g2: GhepChu, g3: XepCau, g4: NgheThanh, g5: BongBay, g6: DapChu };

export function Play60({ id, cl, onBack, onWheel }: { id: ArcId; cl: number; onBack(): void; onWheel(): void }) {
  const [run, setRun] = useState(0);
  return <Run key={run} id={id} cl={cl} onAgain={() => setRun((n) => n + 1)} onBack={onBack} onWheel={onWheel} />;
}

function Run({ id, cl, onAgain, onBack, onWheel }: { id: ArcId; cl: number; onAgain(): void; onBack(): void; onWheel(): void }) {
  const [phase, setPhase] = useState<"count" | "play">("count");
  const { st, api } = useArcRun(phase === "play");
  const pool = useMemo(() => arcPool(cl), [cl]);
  const [res, setRes] = useState<RunResult | null>(null);
  const shakeRef = useRef<HTMLDivElement>(null);
  const start = useCallback(() => setPhase("play"), []);

  useEffect(() => {
    if (st.over && !res) setRes(finishRun(id, st.score, st.correct, st.best));
  }, [st.over, st.score, st.correct, st.best, res, id]);

  useEffect(() => {
    const el = shakeRef.current;
    if (!st.shake || !el) return;
    el.classList.remove("nh-shake");
    void el.offsetWidth;
    el.classList.add("nh-shake");
  }, [st.shake]);

  if (res && st.over) {
    const h = weekHolder(id, callHook<HvDoc[]>("commDocs") || []);
    const week = h ? `${h.name} – ${h.s}` : "Chưa có ai";
    return <EndScreen why={st.over} r={res} week={week} onAgain={onAgain} onWheel={onWheel} onBack={onBack} />;
  }
  if (phase === "count") return <Countdown onDone={start} />;
  const Game = GAME[id];
  return (
    <div ref={shakeRef} className="relative">
      <RunHud st={st} />
      <Game pool={pool} api={api} cl={cl} />
      <Floats st={st} />
    </div>
  );
}
