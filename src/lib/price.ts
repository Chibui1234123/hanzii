/**
 * Card price (spec §6.5, §17.1). Every screen that shows a price must read it
 * from here; never hardcode an amount.
 * - 99.000đ; 79.000đ with the Fanpage code CAMPUS20.
 * - The launch price was removed on 30/11.
 */
import { CAMPUS } from "@/config/campus";

export const FB_CODE = "CAMPUS20";

export interface CardPrice {
  /** amount to transfer */
  amount: number;
  /** struck-through amount, if any */
  was?: number;
  /** CAMPUS20 applied */
  disc: boolean;
}

/** The Fanpage discount can always be used. */
export function discAllowed(): boolean {
  return true;
}

/** Card price now. `disc` = learner chose the CAMPUS20 path. */
export function nhCardPrice(opts: { disc?: boolean; t?: number } = {}): CardPrice {
  const L = CAMPUS.launch;
  return opts.disc ? { amount: L.regular - L.fbOff, was: L.regular, disc: true } : { amount: L.regular, disc: false };
}

/** Vietnamese money format: 99000 → "99.000đ". */
export const vndOf = (n: number): string => Math.round(n).toLocaleString("vi-VN") + "đ";

/** Current card price as text, e.g. "99.000đ". */
export const cardPriceText = (t?: number): string => vndOf(nhCardPrice({ t }).amount);

/** Per-lesson price rounded to 100đ, e.g. "1.800đ" (99.000 / 55). */
export function perLessonText(t?: number): string {
  const per = Math.round(nhCardPrice({ t }).amount / CAMPUS.launch.lessons / 100) * 100;
  return vndOf(per);
}

/** One-line price note used in lock boxes and invites (spec §6.3, §17.3). */
export function nhPriceLine(t?: number): string {
  const p = nhCardPrice({ t });
  return `Thẻ học viên vĩnh viễn ${vndOf(p.amount)}, trả một lần. Nhắn Fanpage kèm mã ${FB_CODE} còn ${vndOf(p.amount - CAMPUS.launch.fbOff)}.`;
}
