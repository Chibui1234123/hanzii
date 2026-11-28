/** Thầy Vương gate battles after lessons 5, 10, 15… (spec §7.6–7.7). */
import { ls } from "@/lib/storage";
import { GT_LESSONS, GT_STAGES, gtLabel } from "@/data/gt-data";
import { gtState } from "@/stores/gt";

/* ===== cổng thử thách ===== */
export const GT_GATES = [5, 10, 15, 20, 25, 30, 35, 42, 47, 52, 55];
export const gmGateOf = (i: number): boolean => GT_GATES.includes(i);
export const gmGateRange = (g: number): [number, number] => {
  const k = GT_GATES.indexOf(g);
  const from = k ? GT_GATES[k - 1] + 1 : 1;
  return [from, g];
};
export const gmGateBig = (g: number): boolean => [15, 30, 42, 55].includes(g);
export function gmGateName(g: number): string {
  const big = gmGateBig(g);
  const [a, b] = gmGateRange(g);
  return big
    ? `Đại chiến cuối quyển ${GT_STAGES.find((s) => g >= s.from && g <= s.to)!.name}`
    : `Trận đấu ${gtLabel(a).split(" – ")[0]} ${a > 30 ? a - 30 : a}–${b > 30 ? b - 30 : b}`;
}
export function gmGates(): Record<number, string> {
  try {
    return JSON.parse(ls.get("nh:gates") || "{}");
  } catch {
    return {};
  }
}
export const gmGatePassed = (g: number): boolean => !!gmGates()[g];
export function gmGateReady(g: number): boolean {
  const [a, b] = gmGateRange(g);
  const s = gtState();
  for (let i = a; i <= b; i++) if (!GT_LESSONS[i] || !s.done[i]) return false;
  return true;
}
export const gmGateOpenList = (): number[] => GT_GATES.filter((g) => gmGateReady(g) && !gmGatePassed(g));
