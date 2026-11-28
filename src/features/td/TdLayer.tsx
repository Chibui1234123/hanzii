/** Floating duel invite card '<tên> mời bạn thách đấu…' (hides after 30 s). */
import { callHook } from "@/services/hooks";
import { toast } from "@/stores/ui";
import { NhIcon } from "@/lib/icons";
import { useTd } from "./state";
import { tdJoin } from "./index";
import { CTA_GHOST } from "./view-styles";

/* ================= td-inv invite card ================= */

/**
 * td.js `tdInvite` card — floating bottom-right card, auto-dismisses after 30s
 * (timeout lives in tdInvite); "Nhận lời" joins the host's room.
 */
export function TdLayer() {
  const inv = useTd((s) => s.invite);
  const setInvite = useTd((s) => s.setInvite);
  if (!inv) return null;
  const close = () => setInvite(null);
  const accept = () => {
    setInvite(null);
    if (callHook("soonLocked", inv.g)) {
      callHook("openSoon", inv.g);
      return;
    }
    // the host's room may have closed, or its state is not here yet
    if (!tdJoin(inv.r)) toast("Không vào được phòng này, có thể bạn ấy đã huỷ. Thử lại sau giây lát nhé.");
  };
  return (
    <div role="status" className="fixed bottom-24 right-4 z-[60] w-72 rounded-2xl border border-[#E4E5F0] bg-white p-4 shadow-2xl">
      <button
        type="button"
        onClick={close}
        aria-label="Đóng"
        className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full text-lg text-[#8A8FA8] hover:bg-[#EFF1F8]"
      >
        ×
      </button>
      <div className="flex items-start gap-3">
        <NhIcon name="swords" cls="red" />
        <p className="pr-5 text-[13px] font-semibold text-[#3D3E5C]">
          {inv.n} mời bạn thách đấu {inv.gameName}!
        </p>
      </div>
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={accept} className="flex-1 rounded-xl bg-[#EA0000] px-3 py-2 text-[13px] font-bold text-white">
          Nhận lời
        </button>
        <button type="button" onClick={close} className={CTA_GHOST + " flex-1"}>
          Để sau
        </button>
      </div>
    </div>
  );
}
