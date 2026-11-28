/**
 * Account chip in the top bar: username + "Đăng xuất". On narrow phones
 * (< 375 px) the menu also holds Lộ trình and Quản trị, which leave the bar.
 */
import { useState } from "react";
import { signOut, useAuth } from "@/services/auth";
import { isOwnerAccount } from "@/services/entitlement";
import { callHook } from "@/services/hooks";
import { CHIP_ICON } from "./chip";

const ITEM = "mt-1.5 w-full rounded-lg border border-[#E4E5F0] py-2 text-[13px] font-bold text-[#050349] min-[375px]:hidden";

export function AccountButton() {
  const user = useAuth((s) => s.user);
  const [ask, setAsk] = useState(false);
  if (!user) return null;
  const go = (hook: string) => {
    setAsk(false);
    callHook(hook);
  };
  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={() => setAsk((v) => !v)}
        aria-expanded={ask}
        aria-label={`Tài khoản ${user.username}`}
        title={`${user.username} – ${user.email}`}
        className={CHIP_ICON}
      >
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21a8 8 0 0 1 16 0" />
        </svg>
      </button>
      {ask && (
        <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-[min(14rem,calc(100vw-24px))] rounded-xl border border-[#E3DACB] bg-white p-3 text-left text-[#050349] shadow-2xl">
          <b className="block truncate text-[14px]">{user.username}</b>
          <span className="block truncate text-[12px] text-[#5C5E80]">{user.email}</span>
          <button type="button" onClick={() => go("openRoadmap")} className={ITEM}>
            Lộ trình 55 bài
          </button>
          {isOwnerAccount() && (
            <button type="button" onClick={() => go("openAdmin")} className={ITEM}>
              Quản trị
            </button>
          )}
          <button type="button" onClick={() => void signOut()} className="mt-2 w-full rounded-lg bg-[#050349] py-2 text-[13px] font-bold text-white">
            Đăng xuất
          </button>
        </div>
      )}
    </div>
  );
}
