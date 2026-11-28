/** Day-based area locks (`NV_LOCK`, spec §6.2). Empty: every area opens on day 1. */
import { usePlayer } from "@/stores/player";
import { isOwner } from "@/services/entitlement";
import { nvDay } from "../srs";

interface NvLockDef {
  day: number;
  pts: number;
  vi: string;
}

export const NV_LOCK: Record<string, NvLockDef> = {};

export function nvLocked(z: string): boolean {
  const L = NV_LOCK[z];
  if (!L || isOwner()) return false;
  return nvDay() < L.day && usePlayer.getState().points < L.pts;
}

export function nvLockMsg(z: string): string {
  const L = NV_LOCK[z];
  if (!L) return "";
  return `🔒 ${L.vi} mở vào ngày học thứ ${L.day} (hoặc khi bạn đạt ${L.pts} điểm). Hôm nay hãy làm nhiệm vụ trước nhé!`;
}
