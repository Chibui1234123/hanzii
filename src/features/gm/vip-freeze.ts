/** Card holders get 1 free streak freeze each ISO week, max 2 kept (spec §15.1, §17.1). */
import { usePlayer } from "@/stores/player";
import { toast } from "@/stores/ui";
import { gmGet, gmSave, GM_FREEZE_MAX } from "@/stores/gm";
import { ls } from "@/lib/storage";
import { wkId } from "@/lib/helpers";
import { permActive, onEntChange } from "@/services/entitlement";

const KEY = "nh:vipfrz";

export function vipWeeklyFreeze(): void {
  if (!usePlayer.getState().entered || !permActive()) return;
  const wk = wkId();
  if (ls.get(KEY) === wk) return;
  ls.set(KEY, wk);
  const g = gmGet();
  if (g.frz >= GM_FREEZE_MAX) return;
  gmSave({ ...g, frz: g.frz + 1 });
  toast("❄️ Quà tuần của Thẻ học viên: +1 thẻ đóng băng chuỗi");
}

usePlayer.subscribe((s, prev) => {
  if (s.entered && !prev.entered) setTimeout(vipWeeklyFreeze, 2500);
});
onEntChange(vipWeeklyFreeze);
