/**
 * "Thẻ học viên vĩnh viễn" buy dialog (spec §17.1): status, price by date,
 * 7 benefits, 3 steps (Fanpage → VietQR → activation code), owner codes.
 */
import { SHEET_BODY, SHEET_CLOSE, SHEET_HEAD, SHEET_OVERLAY, SHEET_PANEL, SHEET_SUB, SHEET_TITLE } from "../sheet";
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
    <div className={SHEET_OVERLAY} onPointerDown={(e) => e.target === e.currentTarget && setBuy(false)}>
      <div role="dialog" aria-labelledby="buyTitle" className={`${SHEET_PANEL} max-w-xl`}>
        <div className={SHEET_HEAD}>
          <div className="font-['Noto_Serif_SC',serif] text-2xl font-semibold text-[#E2B14A]">钥</div>
          <div className="min-w-0 flex-1">
            <h2 id="buyTitle" className={SHEET_TITLE}>Thẻ học viên vĩnh viễn</h2>
            <p className={SHEET_SUB}>Trả một lần, mở toàn bộ khuôn viên mãi mãi</p>
          </div>
          <button type="button" onClick={() => setBuy(false)} aria-label="Đóng" className={`${SHEET_CLOSE} text-xl`}>
            ×
          </button>
        </div>
        <div className={`${SHEET_BODY} space-y-4`}>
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
