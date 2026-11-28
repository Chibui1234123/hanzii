/** Shared Tailwind fragments and scene colours for the mission dialog (spec §7.5). */


/* ---------- shared Tailwind fragments (approximate gt.css classes) ---------- */

export const CHECK =
  "w-full rounded-2xl bg-[#1C1A6B] px-5 py-3.5 text-[15px] font-extrabold text-white shadow-[0_4px_0_#050349] transition enabled:active:translate-y-[3px] enabled:active:shadow-none disabled:bg-[#E4E5F0] disabled:text-[#5B5A7A] disabled:shadow-[0_4px_0_#C9CCE0]";
export const SKIP =
  "rounded-2xl border-2 border-b-4 border-[#E4E5F0] bg-transparent px-4 py-3 text-[14px] font-bold text-[#5B5A7A] enabled:active:translate-y-[3px] enabled:active:border-b-2";
export const OPT =
  "flex flex-col items-start gap-0.5 rounded-2xl border-2 border-b-4 border-[#E4E5F0] bg-transparent px-3.5 py-2.5 text-left text-[#3D3E5C] enabled:hover:border-[#1C1A6B] disabled:opacity-50";
export const OPT_BAD = " border-[#C8102E] bg-[#FDECEE]";
export const OPT_HINT = " border-[#58CC02] shadow-[0_0_0_3px_rgba(88,204,2,.25)]";
export const TILE =
  "inline-flex flex-col items-center rounded-2xl border-2 border-b-4 border-[#E4E5F0] bg-transparent px-3.5 py-1.5 font-['Noto_Serif_SC',serif] text-[22px] leading-tight text-[#3D3E5C] enabled:active:translate-y-[2px] enabled:active:border-b-2 disabled:opacity-60";
export const PLAY_SM =
  "h-14 w-14 self-center rounded-2xl bg-[#1C1A6B] text-2xl text-white shadow-[0_5px_0_#050349] active:translate-y-[3px] active:shadow-none";

export const SCENE_BG: Record<string, string> = {
  cafe: "linear-gradient(180deg,#F7E3C3 0 62%,#8A5A3B 62% 66%,#A8704A 66%)",
  gate: "linear-gradient(180deg,#FFE7C2 0 60%,#B9C2CF 60%)",
  yard: "linear-gradient(180deg,#CFEFFF 0 58%,#8FCB6B 58%)",
  class: "linear-gradient(180deg,#F3EEE3 0 62%,#C89B6D 62%)",
  food: "linear-gradient(180deg,#FFE0C7 0 62%,#C0563C 62%)",
  lib: "linear-gradient(180deg,#EDE4D3 0 62%,#7A5333 62%)",
  bank: "linear-gradient(180deg,#E6EEF8 0 62%,#6E7F96 62%)",
  dorm: "linear-gradient(180deg,#EDE7FA 0 62%,#9C86C9 62%)",
  phone: "linear-gradient(180deg,#1C1A6B 0 62%,#050349 62%)",
};
export const BILL_COL: Record<number, string> = { 50: "#2E7D4F", 20: "#8A5A3B", 10: "#1F5FB0", 5: "#7A4FA0", 1: "#B07A1E" };
