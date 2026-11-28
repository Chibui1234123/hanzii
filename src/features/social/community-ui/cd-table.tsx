/** Nhà sinh hoạt (spec §11): notice board and a group table dialog. */
import { useState } from "react";
import { useUi } from "@/stores/ui";
import { callHook } from "@/services/hooks";
import {
  GP_MAX, GP, cdJoin, cdGroups,
  type GpRow,
} from "../community";
import { GroupPanel } from "./group";
import { cdSit } from "../cdq";

/* ================= nhà sinh hoạt ================= */
export function cdBoard(): void {
  useUi.getState().openRoom({
    mark: "社",
    title: "Bảng tin – Nhóm học",
    sub: `Lập nhóm tối đa ${GP_MAX} người, gửi mã cho bạn bè, rồi cùng ngồi một bàn để chơi`,
    body: <GroupPanel />,
    variant: "default",
  });
}

export function cdOpenTable(i: number): void {
  const g = cdGroups()[i];
  if (!g) {
    callHook("openBoard", "nhom");
    return;
  }
  useUi.getState().openRoom({
    mark: "社",
    title: g.name,
    sub: g.mine ? "Nhóm của bạn" : "Nhóm học công khai – Nhà sinh hoạt",
    body: <CdTableView g={g} i={i} />,
    variant: "default",
  });
}

function CdTableView({ g, i }: { g: GpRow; i: number }) {
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const closeRoom = useUi((s) => s.closeRoom);
  return (
    <div>
      <div className="mb-3 flex justify-between rounded-2xl bg-[#F6F6FA] px-3.5 py-2.5 text-[12.5px] text-[#3D3E5C]">
        <span>{`${g.member_count} bạn học tuần này – ${g.online_count} đang online`}</span>
        <span>{`${g.week_points} điểm tuần`}</span>
      </div>
      {g.mine ? (
        <button
          type="button"
          className="mb-2 w-full rounded-xl bg-[#EA0000] px-4 py-2.5 text-[14px] font-bold text-white"
          onClick={() => {
            closeRoom();
            callHook("openBoard", "nhom");
          }}
        >
          Mở trang nhóm
        </button>
      ) : GP.code ? (
        <p className="mb-2 text-[13px] text-[#5B5A7A]">{`Bạn đang ở nhóm "${GP.name}". Mỗi người chỉ ở một nhóm; hãy rời nhóm hiện tại trước nếu muốn đổi.`}</p>
      ) : (
        <>
          <button
            type="button"
            disabled={busy}
            className="mb-2 w-full rounded-xl bg-[#EA0000] px-4 py-2.5 text-[14px] font-bold text-white disabled:opacity-50"
            onClick={async () => {
              setBusy(true);
              setMsg("Đang vào nhóm…");
              const err = await cdJoin(g);
              setBusy(false);
              if (err) setMsg(err);
              else closeRoom();
            }}
          >
            Vào nhóm này
          </button>
          {msg ? <p className="mb-2 text-[12px] text-[#C8102E]">{msg}</p> : null}
        </>
      )}
      <button type="button" className="w-full rounded-xl border border-[#E4E5F0] px-4 py-2.5 text-[14px] font-bold text-[#050349] hover:border-[#EA0000]" onClick={() => cdSit(i)}>
        Ngồi vào bàn này
      </button>
    </div>
  );
}
