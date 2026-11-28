/**
 * Top-left bar (spec §4): logo, status, 🔥 streak, ⭐ points, Lộ trình, red chat
 * button, admin, owner eye, account. Cream background (28/11) so the red/navy
 * wordmark reads as designed. Responsive: on phones the bar spans the width and
 * spreads its buttons; the online count sits on the logo; below 375 px Lộ trình
 * and Quản trị move into the account menu so nothing is cut off.
 */
import { usePresence } from "@/stores/presence";
import { usePlayer } from "@/stores/player";
import { callHook } from "@/services/hooks";
import { GmButton } from "@/features/gm";
import { asset } from "@/lib/utils";
import { OwnerEye } from "./owner/OwnerEye";
import { AdminButton } from "./owner/AdminButton";
import { AccountButton } from "./AccountButton";
import { CHIP, CHIP_RED } from "./chip";

const ICON = { viewBox: "0 0 24 24", width: 15, height: 15, fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

export function BrandBar() {
  const online = usePresence((s) => s.online);
  const live = usePresence((s) => s.live);
  const points = usePlayer((s) => s.points);
  const entered = usePlayer((s) => s.entered);
  if (!entered) return null;
  const count = /^\d+/.exec(online)?.[0];
  const dot = live ? "#1F9D55" : "#9CA3AF";

  return (
    <div className="fixed left-3 top-[calc(12px+env(safe-area-inset-top,0px))] z-40 flex max-w-[calc(100vw-24px)] items-center gap-1 rounded-2xl border border-[#E3DACB] bg-[rgba(255,248,236,.96)] p-1.5 text-[#050349] shadow-[0_10px_30px_rgba(15,20,35,.22)] backdrop-blur sm:gap-2 sm:pr-2.5 max-[520px]:right-3 max-[520px]:justify-between">
      <span className="relative shrink-0" title={online}>
        <img src={asset("assets/logo.png")} alt="" className="h-9 w-9 pointer-coarse:h-10 pointer-coarse:w-10" />
        {count && (
          <span
            className="absolute -bottom-1 -right-1 min-w-[18px] rounded-full border-2 border-[#FFF8EC] px-1 text-center text-[10px] font-extrabold leading-[14px] text-white min-[521px]:hidden"
            style={{ background: dot }}
            aria-label={online}
          >
            {count}
          </span>
        )}
      </span>
      <div className="leading-tight max-[520px]:hidden">
        <img src={asset("assets/word-light.png")} alt="NowHanzi" className="h-5" />
        <div className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-[#5B5A7A]">
          <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: dot, boxShadow: live ? `0 0 6px ${dot}` : "none" }} />
          {online}
        </div>
      </div>
      <GmButton />
      <button type="button" onClick={() => callHook("openBoard")} aria-label="Xem bảng điểm" className={CHIP}>
        <svg {...ICON}>
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
        {points}
      </button>
      <button type="button" onClick={() => callHook("openRoadmap")} aria-label="Mở lộ trình 55 bài" className={`${CHIP} max-[374px]:hidden`}>
        <svg {...ICON}>
          <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
          <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
        </svg>
        <span className="hidden min-[1140px]:inline">Lộ trình</span>
      </button>
      <button
        type="button"
        onClick={() => callHook("fbOpen", "thanh-tren")}
        aria-label="Nhắn Fanpage NowHanzi"
        title="Nhắn Fanpage NowHanzi – tư vấn 1-1 miễn phí"
        className={CHIP_RED}
      >
        <svg {...ICON}>
          <path d="M4.5 6.5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H11l-4.5 3.5v-3.5h0a2 2 0 0 1-2-2z" />
        </svg>
        <span className="hidden min-[1140px]:inline">Nhắn trung tâm</span>
      </button>
      <AdminButton />
      <OwnerEye />
      <AccountButton />
    </div>
  );
}
