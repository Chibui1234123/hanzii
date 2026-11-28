/** Trang nhóm học – my group: goal, members, cheers, leader tools. */
import { me } from "@/game/engine/state";
import { toast } from "@/stores/ui";
import { dstr, wkId } from "@/lib/helpers";
import {
  GP_MAX, GP_CHEERS, GP, gpReset, gpSave, gpStats, gpOnline, gpWhere, gpCheer, cuidNow, useSocial,
  type HvDoc,
} from "../community";

export function GpMine() {
  useSocial((s) => s.seq);
  return <GpMineBody st={gpStats()} />;
}

export function GpMineBody({ st }: { st: ReturnType<typeof gpStats> }) {
  const today = dstr(),
    wk = wkId();
  const copyInvite = () => {
    const s = `Vào nhóm học "${GP.name}" của mình trong khuôn viên NowHanzi: Bảng thành tích → Nhóm học → nhập mã ${GP.code}`;
    try {
      navigator.clipboard.writeText(s).then(
        () => toast("Đã sao chép lời mời"),
        () => toast("Mã nhóm: " + GP.code),
      );
    } catch {
      toast("Mã nhóm: " + GP.code);
    }
  };
  return (
    <div>
      <div className="mb-2.5 flex items-start justify-between gap-2">
        <div>
          <b className="block text-[15px] text-[#14213D]">{GP.name || "Nhóm học"}</b>
          <span className="text-[12px] text-[#5B5A7A]">{`${st.members.length || 1}/${GP_MAX} thành viên${GP.owner ? " – bạn là trưởng nhóm" : ""}`}</span>
        </div>
        <button type="button" title="Bấm để sao chép mã" className="rounded-lg border border-[#E2B14A] bg-[#FFFBEF] px-2.5 py-1 text-[12.5px] font-bold tracking-widest text-[#050349]" onClick={copyInvite}>
          {`Mã: ${GP.code}`}
        </button>
      </div>
      <div className="mb-3 rounded-2xl bg-[#F6F6FA] p-3">
        <div className="mb-1.5 flex justify-between text-[12.5px] text-[#3D3E5C]">
          <span>{`Mục tiêu tuần: ${Math.min(st.week_points, st.goal)}/${st.goal} điểm`}</span>
          <span>{`Hôm nay ${st.active_today}/${st.members.length || 1} bạn đã học`}</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-[#E4E5F0]">
          <i className="block h-full rounded-full bg-[#EA0000]" style={{ width: `${Math.min(100, (st.week_points / st.goal) * 100)}%` }} />
        </div>
      </div>
      <ul className="mb-3 space-y-1">
        {(st.members.length ? st.members : [{ id: cuidNow(), nickname: me.n, is_group_owner: GP.owner ? 1 : 0 } as unknown as HvDoc]).map((m) => {
          const isMe = m.id === cuidNow(),
            on = isMe ? me : gpOnline(m.id);
          return (
            <li key={m.id || "me"} className="flex items-center gap-2 rounded-lg px-1.5 py-1.5">
              <i className={`h-2.5 w-2.5 shrink-0 rounded-full ${on ? "bg-[#2E9E5B]" : "bg-[#D4D6E4]"}`} />
              <div className="min-w-0 flex-1 leading-tight">
                <span className="block truncate text-[13.5px] font-semibold text-[#14213D]">
                  {(m.nickname || "Học viên") + (isMe ? " (bạn)" : "") + (m.is_group_owner ? " – trưởng nhóm" : "")}
                </span>
                <span className="block text-[11.5px] text-[#8A8FA8]">
                  {[
                    on ? gpWhere(on) : "Không online",
                    m.last_seen && dstr(new Date(m.last_seen)) === today ? "hôm nay đã học" : "hôm nay chưa học",
                    `${m.week === wk ? Number(m.week_points) || 0 : 0} điểm tuần`,
                  ].join(" – ")}
                </span>
              </div>
              {GP.owner && !isMe ? (
                <button
                  type="button"
                  className="shrink-0 text-[12px] font-semibold text-[#5B5A7A] underline"
                  onClick={() => {
                    if (!confirm(`Mời ${m.nickname || "bạn này"} ra khỏi nhóm?`)) return;
                    GP.kick = [...new Set([...(GP.kick || []), m.id])].slice(-30);
                    gpSave();
                  }}
                >
                  Mời ra
                </button>
              ) : null}
            </li>
          );
        })}
      </ul>
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        <span className="text-[12.5px] text-[#5B5A7A]">Cổ vũ cả nhóm:</span>
        {GP_CHEERS.map(([k, txt]) => (
          <button key={k} type="button" className="rounded-full border border-[#E4E5F0] px-2.5 py-1 text-[12.5px] font-semibold text-[#14213D] hover:border-[#EA0000]" onClick={() => gpCheer(k)}>
            {txt}
          </button>
        ))}
      </div>
      {GP.owner ? (
        <label className="mb-3 flex items-center gap-2 text-[12.5px] text-[#3D3E5C]">
          <input
            type="checkbox"
            checked={GP.pub !== false}
            onChange={(e) => {
              GP.pub = e.target.checked;
              gpSave();
              toast(e.target.checked ? "Nhóm đã hiện trong Nhà sinh hoạt" : "Nhóm đã chuyển sang riêng tư");
            }}
          />
          Hiện nhóm trong Nhà sinh hoạt (ai cũng vào được khi còn chỗ)
        </label>
      ) : null}
      <button
        type="button"
        className="text-[13px] font-semibold text-[#C8102E] underline"
        onClick={() => {
          if (!confirm("Rời khỏi nhóm " + GP.name + "?")) return;
          gpReset();
          gpSave();
        }}
      >
        Rời nhóm
      </button>
      <p className="mt-3 text-[11.5px] text-[#8A8FA8]">Nhóm gắn với tài khoản của bạn. Ai có mã đều vào được, trưởng nhóm có thể mời người khác ra.</p>
    </div>
  );
}
