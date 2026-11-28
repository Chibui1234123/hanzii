/** Account chip in the top bar: username + "Đăng xuất" (asks to confirm). */
import { useState } from "react";
import { signOut, useAuth } from "@/services/auth";

export function AccountButton() {
  const user = useAuth((s) => s.user);
  const [ask, setAsk] = useState(false);
  if (!user) return null;
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setAsk((v) => !v)}
        aria-expanded={ask}
        aria-label={`Tài khoản ${user.username}`}
        title={`${user.username} – ${user.email}`}
        className="grid h-9 w-9 place-items-center rounded-full bg-white/15 hover:bg-white/25"
      >
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21a8 8 0 0 1 16 0" />
        </svg>
      </button>
      {ask && (
        <div className="absolute left-0 top-11 z-50 w-56 rounded-xl bg-white p-3 text-left text-[#050349] shadow-2xl">
          <b className="block truncate text-[14px]">{user.username}</b>
          <span className="block truncate text-[12px] text-[#5C5E80]">{user.email}</span>
          <button type="button" onClick={() => void signOut()} className="mt-2 w-full rounded-lg bg-[#050349] py-1.5 text-[13px] font-bold text-white">
            Đăng xuất
          </button>
        </div>
      )}
    </div>
  );
}
