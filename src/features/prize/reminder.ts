/** Floating prize reminder, once a day before and during the prize week (spec §16). */
import { usePlayer } from "@/stores/player";
import { toast } from "@/stores/ui";
import { ls } from "@/lib/storage";
import { dstr } from "@/lib/helpers";
import { prizeState, timeLeft } from "./state";

const KEY = "nh:prizeRemind";

usePlayer.subscribe((s, prev) => {
  if (!s.entered || prev.entered) return;
  setTimeout(() => {
    const st = prizeState();
    if ((st !== "before" && st !== "live") || ls.get(KEY) === dstr()) return;
    ls.set(KEY, dstr());
    toast(
      st === "before"
        ? "🏆 Giải top 3 tuần 30/11–6/12: 300k – 200k – 100k. Xem luật ở Bảng thành tích."
        : `🏆 Tuần giải đang diễn ra! ${timeLeft()}.`,
    );
  }, 6000);
});
