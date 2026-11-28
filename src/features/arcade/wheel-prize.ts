/**
 * Give a wheel prize (spec §13.6). Coins go to the coin wallet (`bonus`),
 * never to points, weekly points or the prize week.
 * Freeze: max 2 kept, otherwise 20 coins. Sunglasses: if owned, 30 coins.
 */
import { gmGet, gmSave, GM_FREEZE_MAX } from "@/stores/gm";
import { WHEEL } from "./rules";
import { addTickets } from "./store";

const SUN = "glass:2";

/** Apply slice `i`; returns the text to announce and whether it is a big prize. */
export function givePrize(i: number): { text: string; big: boolean } {
  const s = WHEEL[i];
  const g = { ...gmGet(), own: [...gmGet().own] };
  let text = s.label;
  let coins = 0;
  if (s.kind === "xu") coins = s.n;
  else if (s.kind === "tix") addTickets(s.n);
  else if (s.kind === "freeze") {
    if (g.frz >= GM_FREEZE_MAX) {
      coins = 20;
      text = "Đã đủ 2 thẻ đóng băng – đổi thành 20 xu";
    } else {
      g.frz += 1;
      text = "+1 thẻ đóng băng chuỗi";
    }
  } else if (g.own.includes(SUN)) {
    coins = 30;
    text = "Đã có Kính râm – đổi thành 30 xu";
  } else {
    g.own.push(SUN);
    text = "Kính râm cho nhân vật! (Hồ sơ → Cửa hàng → Đeo)";
  }
  g.bonus += coins;
  gmSave(g);
  return { text, big: (s.kind === "xu" && s.n >= 50) || s.kind === "sun" };
}
