/** Trang nhóm học (spec §10.3): panel entry + join/create box. */
import { useState } from "react";
import { usePlayer } from "@/stores/player";
import { toast } from "@/stores/ui";
import { GT_ONLY } from "@/game/world/geometry";
import {
  GP_MAX, GP, gpSet, gpSave, gpNewCode, gpPeek, gpOwnerDoc,
  hasComm, cuidNow, useSocial,
  } from "../community";
import { GpMine } from "./group-mine";

/* ================= trang nhóm học ================= */
export function GroupPanel() {
  useSocial((s) => s.seq);
  if (!hasComm())
    return <p className="py-4 text-[13px] text-[#5B5A7A]">Nhóm học cần kết nối mạng và đăng nhập. Hãy mở khuôn viên qua đường link chia sẻ khi có mạng.</p>;
  return GP.code ? <GpMine /> : <GpJoin />;
}

function GpJoin() {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const award = usePlayer((s) => s.award);
  const create = () => {
    const n = name.trim().slice(0, 24);
    if (!n) return;
    gpSet({ code: gpNewCode(), name: n, owner: true, kick: [], joined: Date.now(), pub: true });
    gpSave();
    award(`gp:tao:${GP.code}`, 5, "lập nhóm học");
    toast("Đã tạo nhóm. Gửi mã cho bạn bè nhé!");
  };
  const join = async () => {
    const c = code.trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(c)) {
      setMsg("Mã gồm 6 chữ hoặc số.");
      return;
    }
    setBusy(true);
    setMsg("Đang tìm nhóm…");
    const docs = await gpPeek(c);
    setBusy(false);
    if (!docs) {
      setMsg("Không kết nối được. Thử lại sau nhé.");
      return;
    }
    const own = gpOwnerDoc(docs),
      kick = own && Array.isArray(own.kicked_members) ? own.kicked_members : [],
      mem = docs.filter((m) => !kick.includes(m.id) && m.id !== cuidNow());
    if (!docs.length) {
      setMsg("Không tìm thấy nhóm với mã này.");
      return;
    }
    if (kick.includes(cuidNow())) {
      setMsg("Bạn đã được mời ra khỏi nhóm này nên không vào lại được.");
      return;
    }
    if (mem.length >= GP_MAX) {
      setMsg(`Nhóm đã đủ ${GP_MAX} người.`);
      return;
    }
    gpSet({ code: c, name: (own && own.group_name) || "Nhóm học", owner: false, kick: [], joined: Date.now() });
    gpSave();
    award(`gp:vao:${c}`, 3, "vào nhóm học");
    toast("Đã vào nhóm " + GP.name);
  };
  return (
    <div>
      <p className="mb-3 text-[13px] text-[#5B5A7A]">{`Lập nhóm tối đa ${GP_MAX} người để học cùng nhau: thấy bạn đang ở đâu, cùng đạt mục tiêu tuần và cổ vũ nhau.`}</p>
      <div className="mb-3 rounded-2xl border border-[#E4E5F0] p-3.5">
        <b className="mb-2 block text-[14px] text-[#14213D]">Tạo nhóm mới</b>
        <div className="flex gap-2">
          <input
            className="min-w-0 flex-1 rounded-xl border border-[#E4E5F0] px-3 py-2 text-[14px] outline-none focus:border-[#EA0000]"
            maxLength={24}
            placeholder={GT_ONLY ? "Tên nhóm, ví dụ: Nhóm Nhập môn 1 tối" : "Tên nhóm, ví dụ: Nhóm HSK 1 tối"}
            aria-label="Tên nhóm"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <button type="button" className="shrink-0 rounded-xl bg-[#EA0000] px-4 py-2 text-[13.5px] font-bold text-white" onClick={create}>
            Tạo nhóm
          </button>
        </div>
      </div>
      <div className="rounded-2xl border border-[#E4E5F0] p-3.5">
        <b className="mb-2 block text-[14px] text-[#14213D]">Vào nhóm bằng mã mời</b>
        <div className="flex gap-2">
          <input
            className="min-w-0 flex-1 rounded-xl border border-[#E4E5F0] px-3 py-2 text-[14px] uppercase outline-none focus:border-[#EA0000]"
            maxLength={6}
            placeholder="Mã 6 ký tự"
            aria-label="Mã nhóm"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
          />
          <button type="button" disabled={busy} className="shrink-0 rounded-xl bg-[#050349] px-4 py-2 text-[13.5px] font-bold text-white disabled:opacity-50" onClick={join}>
            Vào nhóm
          </button>
        </div>
        {msg ? <p className="mt-2 text-[12px] text-[#C8102E]">{msg}</p> : null}
      </div>
    </div>
  );
}
