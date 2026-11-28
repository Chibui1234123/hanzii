/**
 * ⚔ Trận đấu với Thầy Vương (spec §7.7): stamina 10, 10 rounds, a right answer
 * takes 1 stamina, win with ≥ 8 right. Win: +30 points, +100 coins, a title and
 * (first gate ever) a one-time buy invite. Lose: list of mixed-up items, retry.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { useUi } from "@/stores/ui";
import { keys, setTarget } from "@/game/engine/state";
import { callHook } from "@/services/hooks";
import { speak } from "@/services/tts";
import { sfx } from "@/services/sfx";
import { GT_LESSONS, gtLabel } from "@/data/gt-data";
import { gmGateRange, gmGateName, gmGatePassed, gmCardOwn } from "../state";
import { buildGate, makeRound, HP, WIN } from "./gate/build";
import { gateWin } from "./gate/rewards";
import { Arena, LoseView, RoundView, WinView } from "./gate/GateParts";

export function openGate(g: number): void {
  const [a, b] = gmGateRange(g);
  // no lesson data in range → an empty round area would soft-lock the dialog
  let hasData = false;
  for (let i = a; i <= b; i++) if (GT_LESSONS[i]) hasData = true;
  if (!hasData) {
    useUi.getState().toast(`${gmGateName(g)} chưa mở – nội dung bài học chưa có.`);
    return;
  }
  keys.clear();
  setTarget(null);
  useUi.getState().openRoom({
    mark: "⚔",
    title: gmGateName(g),
    sub: `Đấu với Thầy Vương – câu hỏi từ ${gtLabel(a)} đến ${gtLabel(b)}`,
    body: <Gate g={g} />,
    variant: "default",
  });
}

const INTRO = { zh: "想过去？先回答我的问题！", vi: "Muốn qua cổng à? Trả lời câu hỏi của thầy trước đã!" };

function Gate({ g }: { g: number }) {
  const S = useMemo(() => buildGate(g), [g]);
  const [phase, setPhase] = useState<"intro" | "q" | "end">("intro");
  const [k, setK] = useState(0);
  const [ok, setOk] = useState(0);
  const [missed, setMissed] = useState<[string, string][]>([]);
  const [say, setSay] = useState(INTRO);
  const [picked, setPicked] = useState<string | null>(null);
  const [win, setWin] = useState(false);
  const [first, setFirst] = useState(false);
  const [hit, setHit] = useState(0);
  const imgRef = useRef<HTMLImageElement>(null);
  const tmr = useRef<ReturnType<typeof setTimeout>>(undefined);
  const round = useMemo(() => makeRound(S.Q[k], S), [k, S]);

  useEffect(() => () => clearTimeout(tmr.current), []);

  useEffect(() => {
    if (!hit) return;
    imgRef.current?.animate(
      [{ transform: "translateX(0)" }, { transform: "translateX(-5px)", offset: 0.25 }, { transform: "translateX(5px)", offset: 0.75 }, { transform: "translateX(0)" }],
      { duration: 300 },
    );
  }, [hit]);

  // per round: Thầy says the prompt; listening rounds auto-play
  useEffect(() => {
    if (phase !== "q" || !round) return;
    setSay(round.talk);
    if (round.kind !== "l") return;
    const t = setTimeout(() => speak(round.right), 200);
    return () => clearTimeout(t);
  }, [phase, round]);

  const finish = (nok: number) => {
    setPhase("end");
    if (nok < WIN) return setSay({ zh: "差一点儿！再来！", vi: "Suýt nữa rồi! Ôn mấy chỗ này rồi đấu lại nhé." });
    setWin(true);
    setFirst(gateWin(g));
    sfx("win");
    callHook("gtConfetti");
    setSay({ zh: "好！你赢了！", vi: "Giỏi lắm, thầy chịu thua! Cổng mở rồi đấy." });
  };

  // defensive: question list ran out (or was empty) → end the match
  useEffect(() => {
    if (phase === "q" && !round) finish(ok);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, round]);

  const pick = (o: string) => {
    if (picked !== null || !round) return;
    setPicked(o);
    const r = o === round.right;
    const nok = ok + (r ? 1 : 0);
    if (r) {
      setOk(nok);
      sfx("ok");
      setHit((h) => h + 1);
      if (round.it.t === "w") gmCardOwn(round.it.w[0]);
    } else {
      sfx("bad");
      setMissed((m) => [...m, [round.qtxt, round.right]]);
    }
    tmr.current = setTimeout(() => {
      setPicked(null);
      if (k + 1 >= S.Q.length) finish(nok);
      else setK(k + 1);
    }, r ? 500 : 1200);
  };

  const left = HP - ok;
  return (
    <div>
      <Arena left={left} say={say} win={win} imgRef={imgRef} />
      {phase === "intro" && (
        <>
          <p className="my-1 mb-3 text-[13.5px] text-[#5B5A7A]">
            {gmGatePassed(g)
              ? "Bạn đã thắng trận này. Đấu lại để ôn."
              : "10 hiệp. Mỗi câu đúng làm Thầy mất 1 sức bền; hạ Thầy còn 2 là thắng. Thua cũng không sao, Thầy sẽ chỉ chỗ cần ôn."}
          </p>
          <button type="button" onClick={() => setPhase("q")} className="mt-2.5 w-full rounded-xl bg-[#EA0000] py-2.5 text-[14px] font-bold text-white">
            ⚔ Bắt đầu trận đấu
          </button>
        </>
      )}
      {phase === "q" && round && <RoundView k={k} round={round} picked={picked} onPick={pick} />}
      {phase === "end" && win && <WinView g={g} ok={ok} first={first} />}
      {phase === "end" && !win && <LoseView left={left} missed={missed} onAgain={() => openGate(g)} />}
    </div>
  );
}
