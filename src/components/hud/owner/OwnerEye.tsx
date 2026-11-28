/**
 * Owner eye toggle (spec §21): shown only to a signed-in owner. Default is
 * "xem như học viên" (sees every lock); pressing it turns on owner rights.
 */
import { useEffect, useState } from "react";
import { getAsLearner, isOwnerAccount, onEntChange, setAsLearner } from "@/services/entitlement";
import { toast } from "@/stores/ui";
import { CHIP_GOLD, CHIP_ICON } from "../chip";

export function OwnerEye({ floating = false }: { floating?: boolean }) {
  const [, tick] = useState(0);
  useEffect(() => onEntChange(() => tick((n) => n + 1)), []);
  if (!isOwnerAccount()) return null;
  const learner = getAsLearner();
  const flip = () => {
    setAsLearner(!learner);
    toast(learner ? "Đã bật quyền chủ trang" : "Đang xem như học viên chưa trả phí");
  };
  const label = learner ? "Đang xem như học viên – bấm để bật quyền chủ trang" : "Đang bật quyền chủ trang – bấm để xem như học viên";
  return (
    <button
      type="button"
      onClick={flip}
      aria-label={label}
      title={label}
      aria-pressed={!learner}
      className={
        floating
          ? `fixed left-3 top-[calc(76px+env(safe-area-inset-top,0px))] z-40 grid h-10 w-10 place-items-center rounded-full shadow-lg md:hidden ${learner ? "bg-[#050349]/90 text-white" : "bg-[#E2B14A] text-[#050349]"}`
          : `max-md:!hidden ${learner ? CHIP_ICON : `${CHIP_GOLD} px-0`}`
      }
    >
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
        <circle cx="12" cy="12" r="3" />
        {learner && <line x1="3" y1="3" x2="21" y2="21" />}
      </svg>
    </button>
  );
}
