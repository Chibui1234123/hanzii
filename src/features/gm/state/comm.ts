/** Community readers for the league tab. */
import { callHook } from "@/services/hooks";

/* ===== community helpers for the league tab (Phase 8) ===== */
export interface CommDoc {
  id: string;
  nickname?: string;
  week_points?: unknown;
  week?: string;
  hsk_level?: unknown;
  vip?: boolean;
}
export const commDb = (): boolean => !!callHook<boolean>("cdb");
export const commDocs = (): CommDoc[] => (callHook<CommDoc[]>("cDocs") as CommDoc[] | undefined) || [];
export const commUid = (): string | undefined => callHook<string>("cuid") as string | undefined;
export const wkPoints = (): number => callHook<number>("wkPoints") ?? 0;
