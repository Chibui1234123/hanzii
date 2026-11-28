/** Zone name pill (top center) + contextual "enter" button. */
import { useUi } from "@/stores/ui";
import { usePlayer } from "@/stores/player";
import { ZONES } from "@/game/world/geometry";
import { enterClick } from "@/game/engine/navigation";
import { callHook } from "@/services/hooks";

export function ZonePill() {
  const zone = useUi((s) => s.zone);
  const entered = usePlayer((s) => s.entered);
  if (!entered || !zone) return null;
  return (
    <div className="fixed left-1/2 top-[calc(74px+env(safe-area-inset-top,0px))] z-40 -translate-x-1/2 rounded-full bg-[#050349]/90 px-4 py-1.5 text-[13px] font-semibold text-white shadow-lg">
      {ZONES[zone] || zone}
    </div>
  );
}

export function EnterButton() {
  const visible = useUi((s) => s.enterVisible);
  const label = useUi((s) => s.enterLabel);
  const entered = usePlayer((s) => s.entered);
  const zone = useUi((s) => s.zone);
  usePlayer((s) => s.points); // re-render when points change (arcade progress)
  if (!entered || !visible || !label) return null;
  // locked area: lock icon + hover hint (spec §3); clicking opens the lock box
  const hint = (zone && callHook<string>("lockHint", zone)) || "";
  return (
    <button
      type="button"
      title={hint || undefined}
      onClick={enterClick}
      // phones: above the 🎯 / progress row and over the goals sheet, so it is never covered (29/11)
      className="fixed bottom-24 left-1/2 z-[60] max-w-[calc(100vw-24px)] -translate-x-1/2 whitespace-nowrap rounded-full bg-[#EA0000] px-5 py-2.5 text-[14px] font-bold text-white shadow-[0_6px_20px_rgba(234,0,0,.45)] ring-2 ring-white/80 transition hover:bg-[#C80000] pointer-coarse:min-h-11 max-[820px]:bottom-[calc(146px+env(safe-area-inset-bottom,0px))]"
    >
      {hint && <span aria-hidden="true">🔒 </span>}
      {label}
      {hint && <span className="sr-only"> – {hint}</span>} <kbd className="ml-1 rounded bg-white/20 px-1.5 py-0.5 text-[11px] pointer-coarse:hidden">E</kbd>
    </button>
  );
}
