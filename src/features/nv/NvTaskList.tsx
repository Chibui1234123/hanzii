/** The 3 tasks of "Mục tiêu hôm nay" (shared by the desktop box and the phone sheet). */
import type { NvTask } from "./tasks";

export function NvTaskList({ ts, cur }: { ts: NvTask[]; cur: NvTask | null }) {
  return (
    <ol className="my-1 flex list-none flex-col gap-1.5 p-0">
      {ts.map((x) => (
        <li key={x.k}>
          <button
            type="button"
            disabled={x.done}
            onClick={() => x.go()}
            className={`flex min-h-[44px] w-full items-center gap-2 rounded-[10px] border border-[#E3DACB] bg-[#FFF8EC] px-2.5 py-1.5 text-left text-[13px] font-semibold ${
              x.done ? "cursor-default line-through opacity-55" : x === cur ? "border-[#EA0000] shadow-[0_0_0_2px_rgba(234,0,0,.15)]" : ""
            }`}
          >
            <span className={`inline-grid shrink-0 place-items-center ${x.done ? "" : "text-[#EA0000]"}`}>{x.done ? "✓" : x.ic}</span>
            {x.t}
          </button>
        </li>
      ))}
    </ol>
  );
}
