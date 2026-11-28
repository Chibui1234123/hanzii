/** Game screen: 4 s countdown, question timer, end screen with Fanpage line (spec §11.1, §17.3). */
import { useEffect, useState, type ReactNode } from "react";
import { me } from "@/game/engine/state";
import { usePlayer } from "@/stores/player";
import { useUi } from "@/stores/ui";
import { lvOf } from "@/game/entities/avatar-svg";
import { callHook } from "@/services/hooks";
import { CDG, cdqGet, cdqActiveAt, cdqPlayers, cdqLeave, type CdqPlayerRow } from "../cdq-core";
import { CdqStage } from "./ChoiceStage";
import { PlayerStrip } from "./Strip";
import { bindCdqUi, cdPlay, cdqLoop, getCdqUi, lastPlay } from "./session";
import { cdPickGame } from "./sit";

export function CdqGame() {
  const [, setTick] = useState(0);
  const [ended, setEnded] = useState(false);
  const [rankRows, setRankRows] = useState<CdqPlayerRow[] | null>(null);
  useEffect(() => {
    const bound = cdqGet();
    bindCdqUi({
      tick: () => setTick((x) => x + 1),
      end: (rows) => {
        setRankRows(rows);
        setEnded(true);
      },
    });
    const t = setInterval(cdqLoop, 150);
    cdqLoop();
    return () => {
      clearInterval(t);
      bindCdqUi(null);
      // chỉ rời ván nếu đây vẫn là ván của mình (ván mới đã thay thế thì giữ nguyên).
      // Defer: StrictMode's simulated unmount re-runs setup (re-binding cdqUi)
      // synchronously, so only a real unmount leaves the game.
      setTimeout(() => {
        if (getCdqUi() === null && cdqGet() === bound) cdqLeave();
      }, 0);
    };
  }, []);

  const cdq = cdqGet();
  if (!cdq) {
    // session lost (e.g. module hot-reload reset) — offer a way back instead of a dead panel
    return (
      <div className="py-8 text-center">
        <p className="text-[14px] font-semibold text-[#5B5A7A]">Ván này đã kết thúc hoặc mất trạng thái.</p>
        <div className="mt-4 flex justify-center gap-2">
          <button
            type="button"
            className="rounded-xl border border-[#E4E5F0] px-4 py-2 text-[13px] font-semibold text-[#5B5A7A]"
            onClick={() => useUi.getState().closeRoom()}
          >
            Đóng
          </button>
          <button
            type="button"
            className="rounded-xl bg-[#EA0000] px-4 py-2 text-[13px] font-bold text-white"
            onClick={() => cdPlay(lastPlay().i, true, lastPlay().g, lastPlay().gm)}
          >
            Chơi lại →
          </button>
        </div>
      </div>
    );
  }
  const now = Date.now(),
    rows = cdqPlayers(lvOf, me.h || 0, me.n, usePlayer.getState().points);

  if (ended && rankRows) {
    const rank = rankRows.findIndex((p) => p.me) + 1;
    return (
      <div>
        <PlayerStrip rows={rankRows} />
        <div className="h-1.5 overflow-hidden rounded-full bg-[#EFF1F8]">
          <i className="block h-full bg-[#EA0000]" style={{ width: "0%" }} />
        </div>
        <div className="mt-4 text-center">
          <div className="mx-auto mb-2 grid h-14 w-14 place-items-center rounded-full bg-[#C8102E] font-['Noto_Serif_SC',serif] text-xl font-bold text-[#FFE7A8]">
            {rank === 1 ? "第一" : "加油"}
          </div>
          <h3 className="text-[17px] font-bold text-[#14213D]">{rank === 1 ? "Bạn thắng ván này!" : `Bạn hạng ${rank}/${rankRows.length}`}</h3>
          <ol className="mx-auto mt-3 max-w-xs space-y-1 text-left">
            {rankRows.map((p, i) => (
              <li key={i} className={`flex items-center justify-between rounded-lg px-3 py-1.5 text-[13.5px] ${p.me ? "bg-[#FFFBEF] font-bold" : "bg-[#F6F6FA]"}`}>
                <b className="truncate text-[#14213D]">{p.n}</b>
                <span className="text-[#5B5A7A]">{`${p.score} điểm`}</span>
              </li>
            ))}
          </ol>
          <div className="mt-4 flex justify-center gap-2">
            <button type="button" className="rounded-xl border border-[#E4E5F0] px-4 py-2 text-[13px] font-semibold text-[#5B5A7A]" onClick={() => useUi.getState().closeRoom()}>
              Rời bàn
            </button>
            <button
              type="button"
              className="rounded-xl border border-[#E4E5F0] px-4 py-2 text-[13px] font-semibold text-[#5B5A7A]"
              onClick={() => {
                const i = cdq.i,
                  gm = cdq.gm;
                cdqLeave();
                cdPickGame(i, gm);
              }}
            >
              Đổi trò
            </button>
            <button
              type="button"
              className="rounded-xl bg-[#EA0000] px-4 py-2 text-[13px] font-bold text-white"
              autoFocus
              onClick={() => cdPlay(cdq.i, !cdqActiveAt(cdq.i), cdq.g, cdq.gm)}
            >
              Ván mới →
            </button>
          </div>
          {callHook<ReactNode>("fbLine", "ket-thuc-van")}
        </div>
      </div>
    );
  }

  if (now < cdq.t0) {
    return (
      <div>
        <PlayerStrip rows={rows} />
        <div className="h-1.5 overflow-hidden rounded-full bg-[#EFF1F8]">
          <i className="block h-full bg-[#EA0000] transition-[width]" style={{ width: "100%" }} />
        </div>
        <div className="mt-6 text-center">
          <p className="text-[13px] text-[#5B5A7A]">Ván bắt đầu sau</p>
          <div className="my-2 text-4xl font-bold text-[#050349]">{Math.ceil((cdq.t0 - now) / 1000)}</div>
          <p className="text-[13px] text-[#5B5A7A]">{(CDG[cdq.g] || CDG.do).sub}</p>
        </div>
      </div>
    );
  }

  const k = Math.min(cdq.N - 1, Math.max(0, Math.floor((now - cdq.t0) / cdq.T)));
  if (cdq.cur !== k) cdq.cur = k;
  const pct = Math.max(0, 100 - (((now - cdq.t0) % cdq.T) / cdq.T) * 100);
  return (
    <div>
      <PlayerStrip rows={rows} />
      <div className="h-1.5 overflow-hidden rounded-full bg-[#EFF1F8]">
        <i className="block h-full bg-[#EA0000] transition-[width] duration-150" style={{ width: `${pct}%` }} />
      </div>
      <div className="mt-3">
        <CdqStage k={k} />
      </div>
    </div>
  );
}
