/** Thử thách runner (spec §7.4): one session of screens; wrong answers come back once at the end. */
import { useCallback, useEffect, useRef, useState } from "react";
import { useWm } from "@/stores/wm";
import { sfx } from "@/services/sfx";
import { pickPraise, type DuoEx } from "../engine";
import { nhFx } from "../fx";
import { ExBody, exHeader } from "./body";
import { DuoEnd, type EndInfo, ReviewEnd } from "./end";
import { finishSession } from "./finish";
import { useDuoKeys } from "./useDuoKeys";
import { ResultFoot } from "./ResultFoot";
import { type Ctx, type DuoInit, type DuoState, type Refs, type Result } from "./types";

/* ---------- the runner ---------- */
export function DuoRunner({ D }: { D: DuoInit }) {
  const [S, setS] = useState<DuoState>(() => {
    const queue = D.ex.slice();
    const cur = queue.shift() ?? null;
    return {
      ...D,
      queue,
      total: D.ex.length,
      done: 0,
      wrong: 0,
      combo: 0,
      best: 0,
      retried: new Set<DuoEx>(),
      t0: Date.now(),
      listenOk: 0,
      cur,
      answered: false,
      turn: 0,
    };
  });
  const [res, setRes] = useState<Result | null>(null);
  const [footEl, setFootEl] = useState<HTMLDivElement | null>(null);
  const [endInfo, setEndInfo] = useState<EndInfo | null>(null);
  const refs = useRef<Refs>({ check: null, opts: [], fx: null, main: null, bar: null });
  const sRef = useRef(S);
  sRef.current = S;
  const ended = !S.cur;

  const advance = useCallback((cont = false) => {
    setRes(null);
    refs.current.opts = [];
    refs.current.fx = null;
    setS((s) => {
      const done = s.done + (cont ? 1 : 0);
      if (!s.queue.length) return { ...s, done, cur: null, answered: false };
      const queue = s.queue.slice();
      const cur = queue.shift()!;
      return { ...s, done, queue, cur, answered: false, turn: s.turn + 1 };
    });
  }, []);

  const bumpListen = useCallback(() => setS((s) => ({ ...s, listenOk: s.listenOk + 1 })), []);

  const resolve = useCallback((ok: boolean, right?: string | null, extra?: string) => {
    const s0 = sRef.current;
    const c = s0.cur;
    if (!c || s0.answered) return;
    const z: string[] =
      c.w && c.t !== "blank" && c.t !== "tonew"
        ? [c.w[0]]
        : c.t === "blank" && c.w
          ? [c.w[0]]
          : c.t === "match" && c.pairs
            ? c.pairs.map((w) => w[0])
            : c.t === "tonew" && c.w
              ? [c.w[0]]
              : [];
    try {
      if (z.length) useWm.getState().hit(z, ok);
    } catch {
      /* noop */
    }
    nhFx(refs.current.fx, ok, { main: refs.current.main, bar: refs.current.bar });
    setS((s) => {
      if (s.answered) return s;
      if (ok) {
        const combo = s.combo + 1;
        try {
          sfx(combo >= 3 ? "combo" : "ok");
        } catch {
          /* noop */
        }
        return { ...s, answered: true, done: s.done + 1, combo, best: Math.max(s.best, combo) };
      }
      try {
        sfx("bad");
      } catch {
        /* noop */
      }
      let queue = s.queue;
      let total = s.total;
      let retried = s.retried;
      if (!retried.has(c)) {
        retried = new Set(retried);
        retried.add(c);
        queue = [...queue, c];
        total++;
      }
      return { ...s, answered: true, wrong: s.wrong + 1, combo: 0, queue, total, retried };
    });
    setRes({ ok, right, extra, praise: pickPraise() });
  }, []);

  const ctx: Ctx = { refs, S, resolve, advance, footEl, res, bumpListen };

  /* end of session — rewards once when the queue drains */
  useEffect(() => {
    if (ended && !endInfo) setEndInfo(finishSession(sRef.current));
  }, [ended, endInfo]);

  useDuoKeys(sRef, refs);

  /* cleanup module-level flags on unmount (dlg close handler) */
  useEffect(() => () => {
    refs.current.opts = [];
  }, []);

  if (ended) {
    if (!endInfo) return null;
    return S.review ? <ReviewEnd ctx={ctx} /> : <DuoEnd ctx={ctx} info={endInfo} />;
  }
  const e = S.cur!;
  const { title, badge } = exHeader(e);
  return (
    <div className="mx-auto flex min-h-[min(640px,calc(100dvh-160px))] w-full max-w-[640px] flex-col gap-3.5">
      <div className="flex items-center gap-3">
        <div className="h-4 flex-1 overflow-hidden rounded-full bg-[#E3E6EF]">
          <i
            ref={(el) => {
              refs.current.bar = el;
            }}
            className="block h-full rounded-full bg-[#C8102E] shadow-[inset_0_4px_0_rgba(255,255,255,.3)] transition-[width] duration-300"
            style={{ width: `${(S.done / Math.max(1, S.total)) * 100}%` }}
          />
        </div>
        <span className="min-w-[46px] text-right font-extrabold text-[#FF9600]" aria-live="polite">
          {S.combo >= 3 ? `连对 ×${S.combo}` : ""}
        </span>
      </div>
      {badge ? (
        <span className="self-start rounded-md border-[1.5px] border-[#C8102E] px-2 py-0.5 text-[12px] font-extrabold tracking-[.12em] text-[#C8102E]">
          {badge}
        </span>
      ) : null}
      <h3 className="border-l-4 border-[#C8102E] pl-3 text-[24px] font-extrabold leading-tight text-[#14163A]">
        {title}
      </h3>
      <div
        ref={(el) => {
          refs.current.main = el;
        }}
        className="flex flex-1 flex-col items-stretch gap-3.5"
      >
        <ExBody key={S.turn} e={e} ctx={ctx} />
      </div>
      <div
        ref={setFootEl}
        className={`sticky bottom-0 -mx-4 -mb-4 mt-auto flex items-center justify-between gap-3 border-t-2 bg-white px-4 pb-4 pt-4 ${
          res ? (res.ok ? "border-transparent bg-[#E4F2EE]" : "border-transparent bg-[#FDECEE]") : "border-[#E3E6EF]"
        }`}
      >
        {res ? <ResultFoot res={res} refs={refs} onNext={() => advance()} /> : null}
      </div>
    </div>
  );
}
