/** Duel waiting screens: host waiting for the guest, guest joined. */
import { GAMES } from "@/data/games-data";
import { toast } from "@/stores/ui";
import { getTd, tdBot, tdPanel } from "./index";
import { CTA_GHOST } from "./view-styles";

/* ================= tdWait (host) ================= */

/** td.js `tdWait` body — room code + waiting copy. */
export function TdWait() {
  const S = getTd();
  if (!S) return null;
  const G = GAMES[S.id];
  const copy = () => {
    try {
      void navigator.clipboard
        .writeText(`Vào khuôn viên NowHanzi, gian ${G.name}, bấm Thách đấu rồi nhập mã phòng ${S.code} để đấu với mình nhé!`)
        .then(() => toast("Đã chép lời mời"));
    } catch {
      /* noop */
    }
  };
  return (
    <div>
      <div className="mb-3 flex flex-col items-center gap-1 rounded-2xl bg-[#F6F4EF] p-4">
        <small className="text-[11px] font-semibold uppercase tracking-wide text-[#8A8FA8]">Mã phòng</small>
        <b className="font-mono text-2xl tracking-[0.2em] text-[#050349]">{S.code}</b>
        <button type="button" onClick={copy} className="mt-1 rounded-full bg-[#050349] px-3 py-1 text-[12px] font-bold text-white">
          Chép mã
        </button>
      </div>
      <p className="mb-3 text-center text-[13px] text-[#5B5A7A]">
        {S.oppName
          ? `Đã gửi lời mời tới ${S.oppName}. Bạn ấy nhận lời là trận đấu bắt đầu.`
          : "Bạn của bạn bấm Thách đấu ở gian này rồi nhập mã trên. Đang chờ…"}
      </p>
      <div className="flex gap-2">
        <button type="button" onClick={() => tdBot(S.id, S.lv)} className={CTA_GHOST + " flex-1"}>
          Đấu với bot
        </button>
        <button type="button" onClick={() => tdPanel(S.id, S.lv)} className={CTA_GHOST + " flex-1"}>
          Huỷ
        </button>
      </div>
    </div>
  );
}

/* ================= tdJoin (guest) ================= */

/** td.js `tdJoin` body — joined a host's room. */
export function TdJoined({ host }: { host: string }) {
  const S = getTd();
  return (
    <div>
      <div className="py-4 text-center text-[16px] font-bold text-[#050349]">Đã vào phòng của {host}</div>
      <p className="mb-3 text-center text-[13px] text-[#5B5A7A]">Chờ một chút, trận đấu sắp bắt đầu…</p>
      <button type="button" onClick={() => S && tdPanel(S.id, S.lv)} className={CTA_GHOST + " w-full"}>
        Rời phòng
      </button>
    </div>
  );
}

export { TdCountdown } from "./TdCountdown";
