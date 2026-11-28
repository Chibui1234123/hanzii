/** Corner invite card host (spec §17.3): auto-hides after 20 s. Mounted in App. */
import { useEffect, useState, type ReactNode } from "react";
import { useUi } from "@/stores/ui";
import { NhIcon } from "../bits";
import { useFb } from "./nudge";
import { fbOpen } from "./FbDialog";

export function FbNudgeHost() {
  const card = useFb((s) => s.card);
  const setCard = useFb((s) => s.setCard);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    setLeaving(false);
    if (!card) return;
    const t1 = setTimeout(() => setLeaving(true), 20000);
    const t2 = setTimeout(() => setCard(null), 20400);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [card, setCard]);

  if (!card) return null;
  const close = () => setCard(null);
  const main = () => {
    close();
    if (card.kind === "buy") useUi.getState().setBuyOpen(true);
    else fbOpen(card.key);
  };

  return (
    <div
      role="status"
      className={`fixed bottom-24 right-3 z-50 w-72 max-w-[calc(100vw-24px)] rounded-2xl border border-[#E4E5F0] bg-white p-4 shadow-2xl transition-opacity duration-300 ${leaving ? "opacity-0" : "opacity-100"}`}
    >
      <button type="button" aria-label="Đóng" className="absolute right-2 top-2 text-lg leading-none text-[#8A8FA8]" onClick={close}>
        ×
      </button>
      <NhIcon k={card.kind === "buy" ? "gift" : "chat"} cls="red" />
      <p className="my-2 text-[13.5px] leading-snug text-[#14213D]">{card.msg}</p>
      <div className="flex gap-2">
        <button type="button" className="rounded-xl bg-[#EA0000] px-3.5 py-1.5 text-[12.5px] font-bold text-white" onClick={main}>
          {card.kind === "buy" ? "Xem Thẻ học viên" : "Nhắn trung tâm"}
        </button>
        <button type="button" className="rounded-xl border border-[#E4E5F0] px-3.5 py-1.5 text-[12.5px] font-bold text-[#5B5A7A]" onClick={close}>
          Để sau
        </button>
      </div>
    </div>
  );
}

/** Invite line at the bottom of every lock box (spec §6.3, §17.3). */
export function fbLine(src: string): ReactNode {
  return (
    <p className="text-[12px] text-[#8A8FA8]">
      Nhắn Fanpage NowHanzi để được tư vấn lộ trình 1-1 miễn phí.{" "}
      <button type="button" className="font-semibold text-[#EA0000] underline" onClick={() => fbOpen(src)}>
        Nhắn ngay →
      </button>
    </p>
  );
}
