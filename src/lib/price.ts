/**
 * Card price by date (spec §6.5, §17.1). Every screen that shows a price must
 * read it from here; never hardcode an amount.
 * - Until 30/11 24:00 (VN): 49.000đ, shown with struck-through 99.000đ.
 * - From 1/12 00:00 (VN): 99.000đ; 79.000đ with the Fanpage code CAMPUS20.
 * - CAMPUS20 never stacks with the launch price.
 */
import { CAMPUS } from "@/config/campus";
import { now } from "./clock";
import { daysLeft } from "./time";

export const FB_CODE = "CAMPUS20";

export interface CardPrice {
  /** amount to transfer */
  amount: number;
  /** struck-through amount, if any */
  was?: number;
  /** launch price period (before 1/12 VN) */
  early: boolean;
  /** CAMPUS20 applied */
  disc: boolean;
  /** days left of the launch price (early only) */
  daysLeft: number;
}

/** True while the launch price applies (before 1/12 00:00 VN). */
export function isLaunch(t = now()): boolean {
  return t < CAMPUS.launch.until;
}

/** Whether the CAMPUS20 discount can be used right now (from 1/12 only). */
export function discAllowed(t = now()): boolean {
  return !isLaunch(t);
}

/** Card price now. `disc` = learner chose the CAMPUS20 path. */
export function nhCardPrice(opts: { disc?: boolean; t?: number } = {}): CardPrice {
  const t = opts.t ?? now();
  const L = CAMPUS.launch;
  if (isLaunch(t)) return { amount: L.early, was: L.regular, early: true, disc: false, daysLeft: daysLeft(L.until, t) };
  const disc = !!opts.disc;
  return disc
    ? { amount: L.regular - L.fbOff, was: L.regular, early: false, disc: true, daysLeft: 0 }
    : { amount: L.regular, early: false, disc: false, daysLeft: 0 };
}

/** Vietnamese money format: 49000 → "49.000đ". */
export const vndOf = (n: number): string => Math.round(n).toLocaleString("vi-VN") + "đ";

/** Current card price as text, e.g. "49.000đ". */
export const cardPriceText = (t?: number): string => vndOf(nhCardPrice({ t }).amount);

/** Per-lesson price rounded to 100đ, e.g. "900đ" (49.000 / 55). */
export function perLessonText(t?: number): string {
  const per = Math.round(nhCardPrice({ t }).amount / CAMPUS.launch.lessons / 100) * 100;
  return vndOf(per);
}

/** One-line price note used in lock boxes and invites (spec §6.3, §17.3). */
export function nhPriceLine(t?: number): string {
  const p = nhCardPrice({ t });
  if (p.early)
    return `Thẻ học viên vĩnh viễn ${vndOf(p.amount)} (giá mở màn đến hết 30/11, còn ${p.daysLeft} ngày; sau đó ${vndOf(p.was!)}).`;
  return `Thẻ học viên vĩnh viễn ${vndOf(p.amount)}, trả một lần. Nhắn Fanpage kèm mã ${FB_CODE} còn ${vndOf(p.amount - CAMPUS.launch.fbOff)}.`;
}
