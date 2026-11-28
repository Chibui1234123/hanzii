/** Feedback bar after Kiểm tra (spec §7.4): green praise or red "再试试 – Chưa đúng" + answer. */
import type { MutableRefObject } from "react";
import type { Refs, Result } from "./types";

export function ResultFoot({ res, refs, onNext }: { res: Result; refs: MutableRefObject<Refs>; onNext: () => void }) {
  return (
    <>
      <div className="flex min-w-[200px] flex-1 flex-col gap-0.5">
        <b className={`text-[22px] ${res.ok ? "text-[#0B5A54]" : "text-[#8E0B20]"}`}>{res.ok ? res.praise : "再试试 – Chưa đúng"}</b>
        {!res.ok && res.right ? (
          <span className="text-[#8E0B20]">
            Đáp án đúng: <b>{res.right}</b>
          </span>
        ) : null}
        {res.extra ? <small className="text-[#14163A]/80">{res.extra}</small> : null}
      </div>
      <button
        type="button"
        autoFocus
        ref={(el) => {
          refs.current.check = el;
        }}
        onClick={onNext}
        className={`ml-auto min-w-[150px] rounded-2xl px-6 py-3.5 text-[16px] font-extrabold uppercase tracking-wide text-white ${
          res.ok ? "bg-[#0F766E] shadow-[0_4px_0_#0B5A54]" : "bg-[#C8102E] shadow-[0_4px_0_#8E0B20]"
        }`}
      >
        {res.ok ? "Tiếp tục" : "Đã hiểu"}
      </button>
    </>
  );
}
