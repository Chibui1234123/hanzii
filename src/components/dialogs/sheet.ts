/**
 * Dialog shell styles (phone audit 28/11): a centred card on larger screens,
 * a full-height sheet on phones (< 640 px wide, or landscape < 500 px tall),
 * with notch / home-bar safe areas. Shared by RoomDialog and BuyDialog.
 */
const PHONE = "max-sm:h-dvh max-sm:max-h-dvh max-sm:max-w-none max-sm:rounded-none";
const SHORT = "[@media(max-height:500px)]:h-dvh [@media(max-height:500px)]:max-h-dvh [@media(max-height:500px)]:rounded-none";

export const SHEET_OVERLAY = "fixed inset-0 z-50 grid place-items-center bg-black/40 p-3 max-sm:p-0 [@media(max-height:500px)]:p-0";
export const SHEET_PANEL = `flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ${PHONE} ${SHORT}`;
export const SHEET_HEAD =
  "flex items-center gap-3 border-b border-[#E4E5F0] bg-[#050349] px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] text-white";
/** Titles wrap to 2 lines instead of being cut with "…". */
export const SHEET_TITLE = "line-clamp-2 text-[16px] font-bold leading-snug";
export const SHEET_SUB = "line-clamp-2 text-[12px] text-white/70";
export const SHEET_CLOSE = "grid h-9 min-w-9 shrink-0 place-items-center rounded-full leading-none text-white/80 hover:bg-white/15 pointer-coarse:h-10 pointer-coarse:min-w-10";
export const SHEET_BODY = "flex-1 overflow-y-auto overscroll-contain p-4 pb-[max(1rem,env(safe-area-inset-bottom))]";
