/** Thách đấu panel (spec §13.5): A. live duel (invite online players, room code, bot) · B. beat-my-score code. */
import { useRef, useState, type FormEvent } from "react";
import { GAMES } from "@/data/games-data";
import { LVN, LVS } from "@/game/world/geometry";
import { usePresence } from "@/stores/presence";
import { callHook } from "@/services/hooks";
import { ChipRow } from "@/features/ui-bits";
import { type TdPeer } from "./state";
import { tdAsync, tdBot, tdDecode, tdHost, tdJoin } from "./index";
import { CARD, CTA_GHOST, CTA_NAVY, MSG } from "./view-styles";

/* ================= tdPanel ================= */

/** td.js `tdPanel` body — "Đấu trực tiếp" + "Gửi mã vượt điểm" cards. */
export function TdPanel({ id, lv0 }: { id: string; lv0: number }) {
  const G = GAMES[id];
  const [lv, setLv] = useState(lv0);
  const [joinMsg, setJoinMsg] = useState("");
  const [codeMsg, setCodeMsg] = useState("");
  const joinRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);
  // repaint when the online roster changes (peers join/leave)
  usePresence((s) => s.online);

  const on: TdPeer[] = [];
  usePresence.getState().others.forEach((o) => {
    const p = o as TdPeer;
    // any online player who can enter Khu vui chơi (spec §13.5, §6.2; plan 21.9)
    if ((p.uid || p.nw) && o.n && p.ao) on.push(p);
  });

  const joinSubmit = (e: FormEvent) => {
    e.preventDefault();
    const c = (joinRef.current?.value || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (c.length !== 4) {
      setJoinMsg("Mã phòng gồm 4 ký tự.");
      return;
    }
    if (!tdJoin(c)) setJoinMsg("Không thấy phòng này. Kiểm tra lại mã, hoặc nhờ bạn tạo phòng mới.");
  };

  const codeSubmit = (e: FormEvent) => {
    e.preventDefault();
    const d = tdDecode(codeRef.current?.value || "");
    if (!d) {
      setCodeMsg("Mã chưa đúng, kiểm tra lại giúp mình nhé.");
      return;
    }
    if (d.id !== id) {
      setCodeMsg(`Mã này của gian ${GAMES[d.id].name}. Ghé gian đó để nhận thách đấu nhé.`);
      return;
    }
    tdAsync(d.id, d.lv, d.seed, { ok: d.ok, tot: d.tot, ms: d.ms });
  };

  return (
    <div>
      <button type="button" onClick={() => callHook("openGame", id)} className="mb-3 text-[13px] font-semibold text-[#5B5A7A] hover:text-[#050349]">
        ← Chơi một mình
      </button>
      {G.lv ? (
        <ChipRow items={LVS().map((l): [string, string] => [String(l), LVN(l)])} active={String(lv)} onPick={(k) => setLv(+k)} />
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className={CARD}>
          <b className="text-[15px] text-[#050349]">Đấu trực tiếp</b>
          <p className="mb-3 mt-0.5 text-[12px] text-[#5B5A7A]">
            Hai bạn làm cùng một bộ câu cùng lúc, thấy điểm nhau chạy. Đúng nhiều hơn thắng, bằng nhau thì ai nhanh hơn thắng.
          </p>
          <div className="mb-3 space-y-1">
            {on.length ? (
              <>
                <small className="text-[11px] font-semibold text-[#8A8FA8]">Đang online, bấm để mời:</small>
                {on.slice(0, 8).map((o) => (
                  <button
                    key={o.uid || o.nw}
                    type="button"
                    onClick={() => tdHost(id, lv, { inv: o.uid || o.nw, name: o.n })}
                    className="flex w-full items-center gap-2 rounded-xl border-2 border-[#E4E5F0] px-2.5 py-1.5 text-left hover:border-[#EA0000]"
                  >
                    <i className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#050349] text-[12px] font-bold not-italic text-white">
                      {o.n.slice(0, 1).toUpperCase()}
                    </i>
                    <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-[#3D3E5C]">{o.n}</span>
                    <em className="text-[11px] font-bold not-italic text-[#EA0000]">Mời</em>
                  </button>
                ))}
              </>
            ) : (
              <small className="block text-[12px] text-[#8A8FA8]">
                Chưa có bạn nào online lúc này. Tạo phòng rồi gửi mã cho bạn, hoặc đấu với bot.
              </small>
            )}
          </div>
          <div className="mb-2 flex gap-2">
            <button type="button" onClick={() => tdHost(id, lv, {})} className={CTA_NAVY}>
              Tạo phòng
            </button>
            <button type="button" onClick={() => tdBot(id, lv)} className={CTA_GHOST}>
              Đấu với bot
            </button>
          </div>
          <form onSubmit={joinSubmit} className="flex gap-2">
            <input
              ref={joinRef}
              maxLength={4}
              placeholder="Mã phòng 4 ký tự"
              aria-label="Mã phòng"
              autoComplete="off"
              className="min-w-0 flex-1 rounded-xl border-2 border-[#E4E5F0] px-3 py-2 text-[14px] font-semibold uppercase outline-none focus:border-[#050349]"
            />
            <button type="submit" className={CTA_GHOST}>
              Vào phòng
            </button>
          </form>
          <p className={MSG}>{joinMsg}</p>
        </div>
        <div className={CARD}>
          <b className="text-[15px] text-[#050349]">Gửi mã vượt điểm</b>
          <p className="mb-3 mt-0.5 text-[12px] text-[#5B5A7A]">
            Chơi xong nhận một mã. Bạn bè nhập mã ở gian này sẽ gặp đúng bộ câu của bạn và tìm cách vượt điểm, không cần
            online cùng lúc.
          </p>
          <div className="mb-2 flex gap-2">
            <button type="button" onClick={() => tdAsync(id, lv, tdNewSeedV(), null)} className={CTA_NAVY}>
              Chơi lấy mã
            </button>
          </div>
          <form onSubmit={codeSubmit} className="flex gap-2">
            <input
              ref={codeRef}
              maxLength={20}
              placeholder="Mã thách đấu, ví dụ TD-…"
              aria-label="Mã thách đấu"
              autoComplete="off"
              className="min-w-0 flex-1 rounded-xl border-2 border-[#E4E5F0] px-3 py-2 text-[14px] font-semibold uppercase outline-none focus:border-[#050349]"
            />
            <button type="submit" className={CTA_GHOST}>
              Nhận thách đấu
            </button>
          </form>
          <p className={MSG}>{codeMsg}</p>
        </div>
      </div>
    </div>
  );
}

export function tdNewSeedV(): number {
  return Math.floor(Math.random() * 60000000) + 1;
}
