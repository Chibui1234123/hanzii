/** "Quản trị" button in the top bar — only for admin accounts (server-checked is_admin()). */
import { useEffect, useState } from "react";
import { isOwnerAccount, onEntChange } from "@/services/entitlement";
import { callHook } from "@/services/hooks";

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
      className="flex items-center gap-1 rounded-full bg-[#E2B14A] px-2.5 py-1 text-[13px] font-bold text-[#050349]"
    >
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z" />
      </svg>
      <span className="hidden min-[1140px]:inline">Quản trị</span>
    </button>
  );
}
