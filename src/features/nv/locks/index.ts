/** Campus area locks (spec §6): 30/11 date lock, 10.000-point arcade rule, NV_LOCK. */
import { lockKind } from "./rules";
import { openSoonBox } from "./SoonBox";
import { openArcBox } from "./ArcBox";

export { SOON_AT, SOON_Z, ARC_Z, lockKind, soonLocked, lockHint, lockLabel, type LockKind } from "./rules";
export { useArc, ARC_GOAL, refreshArc, arcOpen, setArcFast, setArcNear } from "./arcade";
export { NV_LOCK, nvLocked, nvLockMsg } from "./nvlock";
export { openArcBox };

/** Open the right lock box for a locked zone. */
export function openSoon(z: string): void {
  if (lockKind(z) === "arc") openArcBox();
  else openSoonBox(z);
}
