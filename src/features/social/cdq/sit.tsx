/** Nhà sinh hoạt tables (spec §11.1): table label, 'Bạn chơi với ai?' (group / free play), game picker. */
import { useState } from "react";
import { keys, setTarget } from "@/game/engine/state";
import { useUi } from "@/stores/ui";
import { CDG, cdqActiveAt } from "../cdq-core";
import { GP, gpJoinByCode, gpNameOf } from "../community";
import { NhIcon } from "../bits";
import { cdPlay } from "./session";

/* ---------- nhãn vùng ngồi (scene-lib.js roomZone) ---------- */
export function cdTableLabel(i: number): string {
  const act = cdqActiveAt(i);
  return act ? `Ngồi vào bàn – đang chơi ${(CDG[act.g] || CDG.do).name}` : "Ngồi vào bàn";
}

/* ---------- bước 1: chơi với ai ---------- */
export function cdSit(i: number): void {
  const act = cdqActiveAt(i);
  if (act) return cdPlay(i, false, act.g || "do", act.gm || "");
  keys.clear();
  setTarget(null);
  useUi.getState().openRoom({
    mark: "社",
    title: `Bàn ${i + 1} – Bạn chơi với ai?`,
    sub: "Chơi cùng nhóm học bằng mã nhóm, hoặc chơi tự do với người đang ngồi và bạn học ảo",
    body: <CdWho i={i} />,
    variant: "default",
  });
}

export function CdWho({ i }: { i: number }) {
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const join = async () => {
    setBusy(true);
    const err = await gpJoinByCode(code);
    setBusy(false);
    if (err) setMsg(err);
    else cdPickGame(i, GP.code);
  };
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="flex flex-col gap-2 rounded-2xl border border-[#E4E5F0] p-4">
        <NhIcon k="group" cls="red" />
        <b className="text-[15px] text-[#14213D]">Chơi với nhóm</b>
        {GP.code ? (
          <>
            <small className="text-[12px] text-[#5B5A7A]">{`Nhóm của bạn: ${GP.name || "Nhóm học"} – mã ${GP.code}`}</small>
            <button type="button" className="mt-auto rounded-xl bg-[#EA0000] px-4 py-2 text-[13.5px] font-bold text-white" onClick={() => cdPickGame(i, GP.code)}>
              {`Chơi với nhóm ${GP.name || ""}`}
            </button>
          </>
        ) : (
          <>
            <small className="text-[12px] text-[#5B5A7A]">Nhập mã 6 ký tự do trưởng nhóm gửi</small>
            <input
              className="w-full rounded-xl border border-[#E4E5F0] px-3 py-2 text-[14px] uppercase outline-none focus:border-[#EA0000]"
              maxLength={6}
              placeholder="Mã nhóm"
              aria-label="Mã nhóm"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              onKeyDown={(e) => {
                if (e.key === "Enter") join();
              }}
            />
            <button type="button" disabled={busy} className="rounded-xl bg-[#EA0000] px-4 py-2 text-[13.5px] font-bold text-white disabled:opacity-50" onClick={join}>
              {busy ? "Đang tìm nhóm…" : "Vào nhóm và chơi"}
            </button>
            {msg ? <p className="text-[12px] text-[#C8102E]">{msg}</p> : null}
          </>
        )}
      </div>
      <div className="flex flex-col gap-2 rounded-2xl border border-[#E4E5F0] p-4">
        <NhIcon k="free" cls="navy" />
        <b className="text-[15px] text-[#14213D]">Chơi tự do</b>
        <small className="text-[12px] text-[#5B5A7A]">Không cần mã. Ghép với người đang ngồi ở bàn, vắng thì có bạn học ảo.</small>
        <button type="button" className="mt-auto rounded-xl bg-[#050349] px-4 py-2 text-[13.5px] font-bold text-white" onClick={() => cdPickGame(i, "")}>
          Chơi tự do
        </button>
      </div>
    </div>
  );
}

/* ---------- bước 2: chọn trò ---------- */
export function cdPickGame(i: number, gm: string): void {
  useUi.getState().openRoom({
    mark: "社",
    title: `Bàn ${i + 1} – Chọn trò chơi`,
    sub: gm ? `Chơi với nhóm ${gpNameOf(gm)}` : "Chơi tự do",
    body: (
      <div>
        <div className="grid gap-3 sm:grid-cols-3">
          {Object.entries(CDG).map(([k, G]) => (
            <button
              key={k}
              type="button"
              className="flex flex-col items-start gap-1.5 rounded-2xl border border-[#E4E5F0] p-4 text-left transition hover:border-[#EA0000]"
              onClick={() => cdPlay(i, true, k, gm)}
            >
              <NhIcon k={G.ik} cls={{ do: "red", ghep: "navy", thanh: "jade" }[k] || ""} />
              <b className="text-[14.5px] text-[#14213D]">{G.name}</b>
              <small className="text-[12px] leading-snug text-[#5B5A7A]">{G.sub}</small>
            </button>
          ))}
        </div>
        <button type="button" className="mt-3 text-[13px] font-semibold text-[#5B5A7A] underline" onClick={() => cdSit(i)}>
          ← Đổi cách chơi
        </button>
      </div>
    ),
    variant: "default",
  });
}
