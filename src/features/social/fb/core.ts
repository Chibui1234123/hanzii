/**
 * Fanpage funnel core (spec §17.3): prepared messages, click counting
 * (`nh:fbc` by source), +3 points once a day, open Messenger.
 * The source tag in [brackets] at the end of a message is where it was clicked.
 */
import { CAMPUS } from "@/config/campus";
import { me } from "@/game/engine/state";
import { usePlayer } from "@/stores/player";
import { toast } from "@/stores/ui";
import { ls } from "@/lib/storage";
import { dstr } from "@/lib/helpers";
import { cardPriceText, FB_CODE } from "@/lib/price";
import { gtClassLesson, gtWordStats, gmStreak, gtLabel } from "../gt-share";
import { gtState } from "@/stores/gt";

export const FB_URL = CAMPUS.zalo || "https://www.facebook.com/tiengtrungNowHanzi/";
export const FB_SLUG = (FB_URL.match(/facebook\.com\/([^/?#]+)/) || [])[1] || "tiengtrungNowHanzi";
export const FB_MSG_URL = "https://m.me/" + FB_SLUG;
export { FB_CODE };
export const FB_OFF = CAMPUS.launch.fbOff;

/** Message kinds: tv = free 1-1 advice, buy = buy the card, code = buy with CAMPUS20. */
export type FbKind = "tv" | "buy" | "code";

/** Count a show (`s`) or click (`c`) for a source in `nh:fbc`. */
export function fbStat(src: string, f: "s" | "c"): void {
  const S = ls.getJSON<Record<string, { s: number; c: number }>>("nh:fbc", {});
  S[src] = S[src] || { s: 0, c: 0 };
  S[src][f]++;
  ls.setJSON("nh:fbc", S);
}

/** "đang học Nhập môn – Bài 1, xong 0 bài, 0 từ, chuỗi 0 ngày" */
export function fbProgress(): string {
  try {
    const s = gtState();
    const done = Object.keys(s.done).length;
    const n = gtClassLesson(me.cl || 1) || 1;
    const ws = gtWordStats({ from: 1, to: 55 });
    return `đang học ${gtLabel(n)}, xong ${done} bài, ${ws.learned} từ, chuỗi ${gmStreak()} ngày`;
  } catch {
    return "mới bắt đầu học";
  }
}

export function fbText(kind: FbKind, src: string): string {
  const nm = me?.n || "học viên";
  if (kind === "code")
    return `Chào NowHanzi, em là ${nm}. Em muốn dùng mã ${FB_CODE} để mua Thẻ học viên vĩnh viễn (giảm ${FB_OFF.toLocaleString("vi-VN")}đ). [${src}]`;
  if (kind === "buy")
    return `Chào NowHanzi, em là ${nm}. Em muốn mua Thẻ học viên vĩnh viễn giá ${cardPriceText()}. [${src}]`;
  return `Chào NowHanzi, em là ${nm}. Em ${fbProgress()} trong khuôn viên NowHanzi. Em muốn được tư vấn lộ trình 1-1 miễn phí ạ. [${src}]`;
}

/** Copy the message, open Messenger, +3 points once a day. */
export async function fbGo(kind: FbKind, src: string): Promise<void> {
  const t = fbText(kind, src);
  fbStat(src, "c");
  usePlayer.getState().award(`fb:${dstr()}`, 3, "nhắn Fanpage NowHanzi");
  let ok = false;
  try {
    await navigator.clipboard.writeText(t);
    ok = true;
  } catch {
    /* clipboard blocked */
  }
  window.open(FB_MSG_URL, "_blank", "noopener");
  toast(ok ? "Đã chép sẵn tin nhắn, dán vào Messenger rồi gửi nhé!" : "Mở Messenger của NowHanzi…");
}
