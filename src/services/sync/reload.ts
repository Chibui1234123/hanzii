/**
 * After this device's data was replaced or merged with another device's copy,
 * the stores in memory are stale: reload the page once, but only when no
 * lesson / game / purchase dialog is open (checked again every 3 s).
 */
import { useUi, toast } from "@/stores/ui";

export const dialogOpen = () => {
  const ui = useUi.getState();
  return ui.room.open || ui.buyOpen || ui.acadOpen;
};

let waiting = false;

export function reloadWhenSafe(msg: string): void {
  if (waiting) return;
  waiting = true;
  const tick = () => {
    if (dialogOpen()) return void setTimeout(tick, 3000);
    toast(msg);
    setTimeout(() => location.reload(), 600);
  };
  tick();
}
