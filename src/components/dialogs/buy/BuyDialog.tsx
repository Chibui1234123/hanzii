/**
 * "Thẻ học viên vĩnh viễn" buy dialog (spec §17.1): status, price by date,
 * 7 benefits, 3 steps (Fanpage → VietQR → activation code), owner codes.
 */
import { useEffect, useState } from "react";
import { getEnt, isOwner, isOwnerAccount, onEntChange, payNote, payRef } from "@/services/entitlement";
import { discAllowed } from "@/lib/price";
import { ls } from "@/lib/storage";
import { useUi } from "@/stores/ui";
import { PriceBlock, currentPrice } from "./PriceBlock";
import { StepFanpage } from "./StepFanpage";
import { StepQR } from "./StepQR";
import { StepCode } from "./StepCode";
import { OwnerCodes } from "./OwnerCodes";

const DISC_KEY = "nh:fbdisc";
/** Course name in the transfer note. */
const COURSE = "Thẻ học viên vĩnh viễn";

export function BuyDialog() {
  const open = useUi((s) => s.buyOpen);
  const setBuy = useUi((s) => s.setBuyOpen);
  const [, setTick] = useState(0);
  const [discPicked, setDiscPicked] = useState(ls.get(DISC_KEY) === "1");
  const [ref, setRef] = useState("");

  useEffect(() => onEntChange(() => setTick((n) => n + 1)), []);
  useEffect(() => {
    if (open) void payRef().then(setRef);
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setBuy(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setBuy]);

  if (!open) return null;

  const disc = discPicked && discAllowed();
  const price = currentPrice(disc);
  const note = payNote(COURSE, ref);
  const owned = !!getEnt().campus || isOwner();
  const setDisc = (v: boolean) => {
    setDiscPicked(v);
    if (v) ls.set(DISC_KEY, "1");
    else ls.remove(DISC_KEY);
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-3" onPointerDown={(e) => e.target === e.currentTarget && setBuy(false)}>
      <div role="dialog" aria-labelledby="buyTitle" className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center gap-3 border-b border-[#E4E5F0] bg-[#050349] px-4 py-3 text-white">
          <div className="font-['Noto_Serif_SC',serif] text-2xl font-semibold text-[#E2B14A]">钥</div>
          <div className="min-w-0 flex-1">
            <h2 id="buyTitle" className="text-[16px] font-bold">Thẻ học viên vĩnh viễn</h2>
            <p className="text-[12px] text-white/70">Trả một lần, mở toàn bộ khuôn viên mãi mãi</p>
          </div>
          <button type="button" onClick={() => setBuy(false)} aria-label="Đóng" className="grid h-9 w-9 place-items-center rounded-full text-xl text-white/80 hover:bg-white/15">
            ×
          </button>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {owned && <p className="text-[13px] font-semibold text-[#2E7D4F]">✓ Thẻ học viên: đã có, dùng vĩnh viễn</p>}
          <PriceBlock price={price} />
          <ol className="space-y-4 text-[14px]">
            <StepFanpage disc={disc} setDisc={setDisc} />
            <StepQR amount={price.amount} note={note} />
            <StepCode amount={price.amount} payCode={ref} owned={owned} />
          </ol>
          {isOwnerAccount() && isOwner() && <OwnerCodes />}
        </div>
      </div>
    </div>
  );
}
