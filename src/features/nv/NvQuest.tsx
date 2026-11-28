/**
 * Widget "Mục tiêu hôm nay" (nv-quest.js `nvPaint` + #quest nav).
 * Repaint: 4s interval + hook "nvPaint" + storage("nowhanzi-learner-v1").
 * Phones (≤ 820 px): bottom sheet / small button (NvQuestPhone); larger screens: this box.
 */
import { useEffect, useState } from "react";
import { ls } from "@/lib/storage";
import { dstr } from "@/lib/helpers";
import { usePlayer } from "@/stores/player";
import { onHook } from "@/services/hooks";
import { nvTasks, nvFinish, IC_QUEST } from "./tasks";
import { NvInfoLines } from "./NvInfoLines";
import { NvTaskList } from "./NvTaskList";
import { NvQuestPhone } from "./NvQuestPhone";
import { useMedia } from "@/lib/useMedia";

export function NvQuest() {
  const entered = usePlayer((s) => s.entered);
  const scene = usePlayer((s) => (s.meSeq, s.me.sc));
  // open on every login / reload (28/11); the learner can close it
  const [open, setOpen] = useState(true);
  const phone = useMedia("(max-width: 820px)");
  const [, setTick] = useState(0);

  useEffect(() => {
    const repaint = () => setTick((x) => x + 1);
    const id = setInterval(repaint, 4000);
    const off = onHook("nvPaint", repaint);
    const onStore = (e: StorageEvent) => {
      if (e.key === "nowhanzi-learner-v1") repaint();
    };
    window.addEventListener("storage", onStore);
    return () => {
      clearInterval(id);
      off();
      window.removeEventListener("storage", onStore);
    };
  }, []);

  const ts = nvTasks();
  const n = ts.filter((x) => x.done).length;
  const cur = ts.find((x) => !x.done) || null;

  /* xong hết nhiệm vụ → mở thưởng một lần mỗi ngày */
  useEffect(() => {
    if (!entered) return;
    if (n === ts.length && ls.get("nh:q:fin") !== dstr()) {
      ls.set("nh:q:fin", dstr());
      const id = setTimeout(nvFinish, 600);
      return () => clearTimeout(id);
    }
  }, [entered, n, ts.length]);

  if (!entered || scene !== 0) return null;
  if (phone) return <NvQuestPhone ts={ts} n={n} cur={cur} open={open} setOpen={setOpen} />;

  return (
    <nav
      aria-label="Mục tiêu hôm nay"
      className={`fixed left-3 top-[calc(84px+env(safe-area-inset-top,0px))] z-30 w-auto min-w-[330px] max-w-[380px] border border-white/55 bg-[rgba(255,248,236,.92)] px-2.5 py-1 text-[#050349] shadow-[0_10px_30px_rgba(15,20,35,.25)] backdrop-blur min-[1140px]:left-auto min-[1140px]:right-[196px] min-[1140px]:top-[calc(16px+env(safe-area-inset-top,0px))] ${
        open ? "max-h-[calc(100dvh-120px)] overflow-y-auto overscroll-contain rounded-[18px]" : "rounded-full"
      }`}
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex min-h-[46px] w-full cursor-pointer items-center justify-between gap-3 px-1.5 py-0.5"
      >
        <em className="inline-grid place-items-center text-[#7A4E3A] not-italic">{IC_QUEST}</em>
        <b className="font-bold">Mục tiêu hôm nay</b>
        <span className="px-0.5 text-[13px] font-extrabold">
          {n}/{ts.length}
        </span>
        <s className="inline-flex items-center gap-[5px] no-underline">
          {ts.map((x) => (
            <u key={x.k} className={`block h-[9px] w-[9px] rounded-full no-underline ${x.done ? "bg-[#EA0000]" : "bg-black/25"}`} />
          ))}
        </s>
        <i className="ml-0.5 not-italic text-[#5B5A7A]">{open ? "▴" : "›"}</i>
      </button>
      {open && <NvTaskList ts={ts} cur={cur} />}
      {open && <NvInfoLines />}
    </nav>
  );
}
