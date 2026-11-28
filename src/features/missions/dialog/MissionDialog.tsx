/** Mission dialogue (spec §7.5): chat-style scene with an NPC; steps listen → dialogue → say; end card and rewards. */
import { useEffect, useMemo, useRef, useState } from "react";
import { ls } from "@/lib/storage";
import { speak } from "@/services/tts";
import { msDone, msGet } from "../core";
import { missionRewards } from "./finish";
import type { MsLine as MsLineData } from "../data";
import { Act } from "./Act";
import { EndCard } from "./EndCard";
import { Row } from "./Row";
import { SceneHeader } from "./Scene";
import { type Api, type Msg } from "./types";

export function MissionDialog({ id }: { id: string }) {
  const M = useMemo(() => msGet(id), [id]);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [actIdx, setActIdx] = useState<number | null>(null);
  const [prog, setProg] = useState(0);
  const [nopy, setNopy] = useState(() => ls.get("nh:mspy") === "0");
  const [end, setEnd] = useState<null | { first: boolean; sec: number; fr: number; gift: string }>(null);

  const seq = useRef(0);
  const st = useRef({ i: -1, miss: 0, t0: Date.now(), tapped: 0, listenN: 0, listenOk: 0, spoke: 0 });
  const timers = useRef<number[]>([]);
  const dead = useRef(false);
  const started = useRef(false);
  const logRef = useRef<HTMLDivElement>(null);
  const actRef = useRef<HTMLDivElement>(null);

  const later = (fn: () => void, t: number) => {
    const h = window.setTimeout(() => {
      if (!dead.current) fn();
    }, t);
    timers.current.push(h);
  };

  const note = (t: string, cls?: string) =>
    setMsgs((m) => [...m, { id: ++seq.current, k: "n", t, cls }]);
  const bubble = (who: "npc" | "me", L: MsLineData, o: { mute?: boolean; hidden?: boolean } = {}): number => {
    const id = ++seq.current;
    setMsgs((m) => [...m, { id, k: "b", who, L, hid: !!o.hidden }]);
    if (who === "npc" && !o.mute) later(() => speak(L.zh.replace(/……|——/g, "，")), 120);
    return id;
  };
  const reveal = (mid: number) =>
    setMsgs((m) => m.map((x) => (x.id === mid ? { ...x, hid: false } : x)));

  const next = () => {
    if (dead.current || !M) return;
    const i = ++st.current.i;
    const s = M.steps[i];
    setProg(Math.min(100, (i / M.steps.length) * 100));
    setActIdx(null);
    if (!s) return finish();
    if (s.k === "npc") {
      bubble("npc", s);
      return later(next, 1100);
    }
    if (s.k === "auto") {
      bubble("me", s, { mute: true });
      speak(s.zh);
      return later(next, 1300);
    }
    if (s.k === "beat") {
      note(s.t, "beat");
      return later(next, 450);
    }
    if (s.k === "story") note(s.t, "story");
    setActIdx(i);
  };
  const go = (t: number) => later(next, t);

  function finish() {
    if (!M) return;
    const r = missionRewards(M, id, st.current);
    setProg(100);
    setActIdx(null);
    setEnd(r);
  }

  /* mount: tip note + kick off after 350ms (msStart tail) */
  useEffect(() => {
    dead.current = false;
    if (!started.current) {
      started.current = true;
      if (Object.values(msDone()).reduce((a, c) => a + c, 0) < 2)
        note("Chạm vào bất kỳ chữ nào để xem nghĩa – bấm “Dịch” nếu cần", "tip");
    }
    if (st.current.i === -1) later(next, 350);
    return () => {
      dead.current = true;
      timers.current.forEach((h) => window.clearTimeout(h));
      timers.current = [];
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* msScroll: keep last log row above the sticky action area */
  useEffect(() => {
    const h = requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const log = logRef.current;
        if (!log?.lastElementChild) return;
        const el = log.lastElementChild as HTMLElement;
        el.style.scrollMarginBottom = `${(actRef.current?.offsetHeight || 0) + 12}px`;
        el.scrollIntoView({ block: "end", behavior: "smooth" });
      }),
    );
    return () => cancelAnimationFrame(h);
  }, [msgs, actIdx, end]);

  if (!M) return null;

  const api: Api = {
    next,
    go,
    later,
    clearAct: () => setActIdx(null),
    bubble,
    reveal,
    note,
    chip: (w) => setMsgs((m) => [...m, { id: ++seq.current, k: "chip", w }]),
    miss: () => st.current.miss++,
    listenHit: () => st.current.listenN++,
    listenOk: () => (st.current.listenOk = 1),
    spoke: () => (st.current.spoke = 1),
    tapped: () => st.current.tapped++,
  };

  const step = actIdx != null ? M.steps[actIdx] : null;

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-104px)] w-full max-w-[680px] flex-col gap-2.5">
      {/* progress bar + pinyin toggle (ms-top) */}
      <div className="flex items-center gap-2.5">
        <div className="h-4 flex-1 overflow-hidden rounded-full bg-[#E4E5F0]">
          <i className="block h-full rounded-full bg-[#EA0000] transition-[width] duration-300" style={{ width: prog + "%" }} />
        </div>
        <button
          type="button"
          onClick={() => {
            const v = !nopy;
            setNopy(v);
            ls.set("nh:mspy", v ? "0" : "1");
          }}
          className="whitespace-nowrap rounded-[10px] border-2 border-[#E4E5F0] bg-transparent px-2.5 py-1 text-[13px] font-bold text-[#5B5A7A]"
        >
          Pinyin: {nopy ? "tắt" : "bật"}
        </button>
      </div>

      <SceneHeader M={M} onTap={api.tapped} />


      {/* chat log (ms-log) */}
      <div ref={logRef} aria-live="polite" className="flex flex-1 flex-col gap-2.5 py-1">
        {msgs.map((m) => (
          <Row key={m.id} m={m} M={M} nopy={nopy} onTap={api.tapped} />
        ))}
      </div>

      {/* action area (ms-act, sticky like the original) */}
      {(step || end) && (
        <div
          ref={actRef}
          className={
            end
              ? "static flex flex-col items-stretch gap-2.5 py-2"
              : "sticky bottom-0 -mx-4 -mb-4 flex flex-col items-stretch gap-2.5 border-t-2 border-[#E4E5F0] bg-white px-4 pb-4 pt-3.5"
          }
        >
          {end ? (
            <EndCard M={M} end={end} miss={st.current.miss} onTap={api.tapped} />
          ) : step ? (
            <Act key={actIdx} s={step} api={api} nopy={nopy} />
          ) : null}
        </div>
      )}
    </div>
  );
}
