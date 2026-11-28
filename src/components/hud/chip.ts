/**
 * Top-bar button styles (cream bar, 28/11). One base size for every chip:
 * 36 px, 40 px on touch screens; width follows the content (no fixed widths).
 */
const BASE =
  "flex h-9 min-w-9 shrink-0 items-center justify-center gap-1 rounded-full px-2.5 text-[13px] font-bold tabular-nums transition-colors pointer-coarse:h-10 pointer-coarse:min-w-10";

/** Neutral chip: light navy on cream, navy text. */
export const CHIP = `${BASE} bg-[#050349]/[0.07] text-[#050349] hover:bg-[#050349]/[0.13]`;
/** Brand red (chat with the centre). */
export const CHIP_RED = `${BASE} bg-[#EA0000] text-white hover:bg-[#C80000]`;
/** Gold (admin). */
export const CHIP_GOLD = `${BASE} border border-[#C99526] bg-[#E2B14A] text-[#050349] hover:bg-[#D9A73E]`;
/** Round icon-only chip (account, owner eye). */
export const CHIP_ICON = `${CHIP} px-0`;
