/**
 * Winning a gate (spec §7.7): first win of this gate → +30 points, +100 coins,
 * a title in the profile; the first gate ever won also shows the buy invite
 * once (spec §17.3, source `cong-<bài>`), never to card holders.
 */
import { usePlayer } from "@/stores/player";
import { gmGet, gmSave } from "@/stores/gm";
import { ls } from "@/lib/storage";
import { dstr } from "@/lib/helpers";
import { callHook } from "@/services/hooks";
import { cardPriceText, perLessonText } from "@/lib/price";
import { gmGateName, gmGates } from "../../state";

/** Record the win; returns true if it is the first win of this gate. */
export function gateWin(g: number): boolean {
  const G = gmGates();
  const anyBefore = Object.keys(G).length > 0;
  const first = !G[g];
  G[g] = dstr();
  ls.set("nh:gates", JSON.stringify(G));
  if (!first) return false;
  usePlayer.getState().award(`gate:${g}`, 30, "thắng " + gmGateName(g));
  const gm = { ...gmGet(), titles: [...(gmGet().titles || []), gmGateName(g)] };
  gm.bonus += 100;
  gmSave(gm);
  if (!anyBefore)
    callHook(
      "fbNudge",
      `cong-${g}`,
      `Bạn vừa qua cổng, giỏi lắm! Thẻ học viên vĩnh viễn ${cardPriceText()} – chỉ khoảng ${perLessonText()} mỗi bài: mở ngay mọi bài, Thư viện, Khu vui chơi.`,
      "buy",
    );
  return true;
}
