/**
 * Which campus areas are locked (spec §6.2):
 * - Thư viện, Văn phòng tuyển sinh: locked until 30/11/2026 00:00 (device
 *   time) for free learners.
 * - Khu vui chơi (6 booths + wheel): locked until the school reaches
 *   10.000 points, NOT by date.
 * Card holders, website-pass holders and the owner (owner mode on) enter
 * everything now. Everything else is open for everyone.
 */
import { now } from "@/lib/clock";
import { localTime } from "@/lib/time";
import { campusActive } from "@/services/entitlement";
import { arcOpen, useArc, ARC_GOAL } from "./arcade";

export const SOON_AT = localTime(2026, 11, 30, 0, 0);

/** Areas locked until 30/11. */
export const SOON_Z: Record<string, string> = {
  thu: "Thư viện",
  tuvan: "Văn phòng tuyển sinh",
};

/** Arcade zones (10.000-point rule). */
export const ARC_Z = ["g1", "g2", "g3", "g4", "g5", "g6", "quay"];

export type LockKind = "soon" | "arc";

/** Lock type of a zone right now, or null if open for this learner. */
export function lockKind(z: string): LockKind | null {
  if (campusActive()) return null;
  if (SOON_Z[z] && now() < SOON_AT) return "soon";
  if (ARC_Z.includes(z) && !arcOpen()) return "arc";
  return null;
}

export const soonLocked = (z: string) => lockKind(z) !== null;

/** Hover hint for the locked "Vào" button (spec §3). */
export function lockHint(z: string): string {
  const k = lockKind(z);
  if (k === "soon") return "Ra mắt 30/11";
  if (k === "arc") return "Mở khi cả trường đạt 10.000 điểm";
  return "";
}

/** Map label above a locked area (spec §5). */
export function lockLabel(z: string): string {
  const k = lockKind(z);
  if (k === "soon") return "🔒 Ra mắt 30/11";
  if (k === "arc") return `🔒 Cả trường ${useArc.getState().total.toLocaleString("vi-VN")}/${ARC_GOAL.toLocaleString("vi-VN")} điểm`;
  return "";
}
