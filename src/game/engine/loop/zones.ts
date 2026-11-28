/** Zone detection, "Vào" label, auto-enter and auto-exit per scene (spec §3). */
import { me, keys, target, zoneNow, setZoneNow } from "../state";
import { zoneOf, ENTER } from "@/game/world/geometry";
import { AUTO_ENTER, atDoor, enterText, navState, classZone, pronZone, roomZone, leaveClass, leavePron, leaveRoomScene, doEnter, pushing, outReady, classAction, pronAction, roomAction, lvName } from "../navigation";
import { clsName, GT_ONLY, FLR } from "@/game/world/geometry";
import { RS, RID } from "@/game/scenes/geometry-rooms";
import { getCurLevel } from "@/lib/curriculum";
import { useUi } from "@/stores/ui";

/** Campus zone detection + auto-enter (loop.js mid-section). */
export function campusZone(now: number): void {
  const z = zoneOf(me.x, me.y);
  const ui = useUi.getState();
  if (z !== zoneNow) {
    setZoneNow(z);
    navState.zoneT = now;
    navState.autoFired = false;
    if (navState.autoSkip && z !== navState.autoSkip) navState.autoSkip = "";
  }
  if (!keys.size && !target) navState.autoFired = false;
  if (
    AUTO_ENTER.has(zoneNow) &&
    zoneNow !== navState.autoSkip &&
    !navState.autoFired &&
    !ui.room.open &&
    me.sc === 0 &&
    me.d === 3 &&
    pushing("u") &&
    atDoor(zoneNow)
  ) {
    navState.autoFired = true;
    doEnter();
  }
  ui.setZone(z, ENTER[z] ? (AUTO_ENTER.has(z) ? "Đi vào cửa" : enterText(z)) : undefined);
}

/** Interior zone detection + enter label + auto-exit (drawXxx tail logic). */
export function interiorZone(now: number): void {
  const ui = useUi.getState();

  if (me.sc === 1) {
    const z = classZone();
    const key = z ? z.k + (z.seat ?? "") : "";
    const prev = navState.cz;
    const pkey = prev ? prev.k + (prev.seat ?? "") : "";
    if (key !== pkey) {
      navState.cz = z;
      if (z && z.k === "out") navState.outT = now;
      else navState.outSkip = false;
      if (z && z.k === "sit") {
        const zz = z;
        setTimeout(() => {
          if (navState.cz && navState.cz.k === "sit" && navState.cz.seat === zz.seat && me.sc === 1 && me.seat < 0 && !useUi.getState().room.open)
            classAction(navState.cz);
        }, 300);
      }
    }
    if (navState.cz && navState.cz.k === "out" && outReady(navState.outSkip)) {
      leaveClass();
      return;
    }
    ui.setZone(
      (z && z.k === "stand" ? "Đang ngồi học, lớp " : "Lớp ") + clsName(me.cl || getCurLevel()) + (GT_ONLY ? "" : FLR.lop === "gt" ? " – Tầng 2" : " – Tầng 1"),
      z && z.k !== "stand" ? z.label || "" : "",
    );
    return;
  }

  if (me.sc === 2) {
    const z = pronZone();
    const key = z ? z.k + (z.lv || "") : "";
    const prev = navState.pz;
    const pkey = prev ? prev.k + (prev.lv || "") : "";
    if (key !== pkey) {
      navState.pz = z;
      if (z && z.k === "out") navState.outT = now;
      else navState.outSkip = false;
      if (z && (z.k === "lv" || z.k === "mirror" || z.k === "rp")) {
        const zz = z;
        setTimeout(() => {
          if (navState.pz && navState.pz.k === zz.k && (navState.pz.lv || 0) === (zz.lv || 0) && me.sc === 2 && !useUi.getState().room.open)
            pronAction(navState.pz);
        }, 300);
      }
    }
    if (navState.pz && navState.pz.k === "out" && outReady(navState.outSkip)) {
      leavePron();
      return;
    }
    ui.setZone(z && z.k === "lv" ? "Phòng phát âm, khu " + lvName(z.lv!) : "Phòng phát âm", z ? z.label || "" : "");
    return;
  }

  // phòng chung
  const z = roomZone();
  const key = z ? z.k + (z.lv || "") + (z.i ?? "") : "";
  const prev = navState.rz;
  const pkey = prev ? prev.k + (prev.lv || "") + (prev.i ?? "") : "";
  if (key !== pkey) {
    navState.rz = z;
    if (z && z.k === "out") navState.outT = now;
    else {
      navState.outSkip = false;
      if (z) {
        const zz = z;
        setTimeout(() => {
          if (navState.rz && navState.rz.k === zz.k && (navState.rz.lv || 0) === (zz.lv || 0) && me.sc >= 3 && !useUi.getState().room.open)
            roomAction(navState.rz);
        }, 350);
      }
    }
  }
  if (navState.rz && navState.rz.k === "out" && outReady(navState.outSkip)) {
    leaveRoomScene();
    return;
  }
  const id = RID[me.sc] || "thu";
  ui.setZone(
    RS[id].vi + (me.sc === 3 && !GT_ONLY ? (FLR.thu === "gt" ? " – Tầng 2 Giao tiếp" : " – Tầng 1 HSK") : ""),
    z ? z.label || "" : "",
  );
}
