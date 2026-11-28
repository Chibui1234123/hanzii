/** "Quản trị" button in the top bar — only for admin accounts (server-checked is_admin()). */
import { useEffect, useState } from "react";
import { isOwnerAccount, onEntChange } from "@/services/entitlement";
import { callHook } from "@/services/hooks";
import { CHIP_GOLD } from "../chip";

export function AdminButton() {
  const [, tick] = useState(0);
  useEffect(() => onEntChange(() => tick((n) => n + 1)), []);
  if (!isOwnerAccount()) return null;
  return (
    <button
      type="button"
      onClick={() => callHook("openAdmin")}
      aria-label="Mở trang quản trị"
      title="Quản trị: thanh toán, mã kích hoạt"
      className={`${CHIP_GOLD} max-[374px]:hidden`}
    >
      <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z" />
      </svg>
      <span className="hidden min-[1140px]:inline">Quản trị</span>
    </button>
  );
}
