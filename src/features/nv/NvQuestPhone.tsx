/**
 * "Mục tiêu hôm nay" on phones (≤ 820 px, 28/11): a bottom sheet (open on every
 * login / reload, at most 70 % of the screen, scrolls inside) with a close ×.
 * Closed, it shrinks to a small "🎯 n/3" button so the map and roads stay visible.
 */
import type { NvTask } from "./tasks";
import { IC_QUEST } from "./tasks";
import { NvTaskList } from "./NvTaskList";
import { NvInfoLines } from "./NvInfoLines";

interface Props {
  ts: NvTask[];
  n: number;
  cur: NvTask | null;
  open: boolean;
  setOpen: (v: boolean) => void;
}

export function NvQuestPhone({ ts, n, cur, open, setOpen }: Props) {
  if (!open)
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Mở mục tiêu hôm nay, đã xong ${n}/${ts.length}`}
        className="fixed bottom-[calc(72px+env(safe-area-inset-bottom,0px))] left-3 z-30 flex h-11 items-center gap-1.5 rounded-full border border-[#E3DACB] bg-[rgba(255,248,236,.96)] px-3 text-[13px] font-extrabold text-[#050349] shadow-[0_6px_18px_rgba(15,20,35,.25)] backdrop-blur"
      >
        <span className="inline-grid place-items-center text-[#7A4E3A]">{IC_QUEST}</span>
        {n}/{ts.length}
        {cur && <span className="h-2 w-2 rounded-full bg-[#EA0000]" aria-hidden="true" />}
      </button>
    );

  return (
    <nav
      aria-label="Mục tiêu hôm nay"
      className="fixed inset-x-2 bottom-[calc(8px+env(safe-area-inset-bottom,0px))] z-[45] max-h-[min(70dvh,calc(100dvh-96px))] overflow-y-auto overscroll-contain rounded-2xl border border-[#E3DACB] bg-[rgba(255,248,236,.97)] px-2.5 pb-2.5 text-[#050349] shadow-[0_-8px_30px_rgba(15,20,35,.3)] backdrop-blur"
    >
      <div className="sticky top-0 z-10 -mx-2.5 flex items-center gap-2 bg-[rgba(255,248,236,.97)] px-2.5 pb-1 pt-2">
        <span className="inline-grid place-items-center text-[#7A4E3A]">{IC_QUEST}</span>
        <b className="font-bold">Mục tiêu hôm nay</b>
        <span className="text-[13px] font-extrabold">
          {n}/{ts.length}
        </span>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Thu gọn mục tiêu hôm nay"
          className="ml-auto grid h-10 w-10 place-items-center rounded-full text-[22px] leading-none text-[#5B5A7A] hover:bg-black/5"
        >
          ×
        </button>
      </div>
      {!cur && <p className="px-1 py-1 text-[12px] font-bold text-[#1F7A4D]">✓ Hôm nay đã xong, hẹn mai!</p>}
      <NvTaskList ts={ts} cur={cur} />
      <NvInfoLines />
    </nav>
  );
}
