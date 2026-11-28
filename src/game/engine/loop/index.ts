/** Game loop: movement per frame (keys or click target, waypoints through the arcade gate), start/stop. */
import { me, keys, setTarget, target } from "../state";
import { SPEED, blocked } from "@/game/world/geometry";
import { SEATS, cblocked, pblocked, rblocked } from "@/game/scenes/geometry-rooms";
import { usePlayer } from "@/stores/player";
import { usePresence } from "@/stores/presence";
import { useUi } from "@/stores/ui";
import { sendMove } from "@/services/presence/runtime";
import { campusZone, interiorZone } from "./zones";
import { nextWaypoint, route } from "../pathfind";

export type FrameFn = (now: number, dt: number) => void;
export const frameFns = new Set<FrameFn>();

/** Subscribe to every animation frame (after tick). Returns unsubscribe. */
export function onFrame(fn: FrameFn): () => void {
  frameFns.add(fn);
  return () => frameFns.delete(fn);
}

export let wasMoving = false;
export let last = performance.now();
export let rafId = 0;
export let running = false;

export function blocker(): (x: number, y: number) => boolean {
  if (me.sc === 1) return cblocked;
  if (me.sc === 2) return pblocked;
  if (me.sc >= 3) return (x, y) => rblocked(x, y, me.sc);
  return blocked;
}

export function tick(dt: number): void {
  const { entered } = usePlayer.getState();
  const roomOpen = useUi.getState().room.open;
  if (entered && !roomOpen) {
    const B = blocker();
    let dx = 0,
      dy = 0;
    if (keys.has("u")) dy--;
    if (keys.has("d")) dy++;
    if (keys.has("l")) dx--;
    if (keys.has("r")) dx++;
    if (!dx && !dy && target) {
      const vx = target.x - me.x,
        vy = target.y - me.y,
        L = Math.hypot(vx, vy);
      if (L < 5) nextWaypoint();
      else {
        dx = vx / L;
        dy = vy / L;
      }
    }
    if ((dx || dy) && me.seat >= 0) {
      const p = SEATS[me.seat];
      me.seat = -1;
      me.x = p.x;
      me.y = p.y + 44;
    }
    if (dx || dy) {
      const L = Math.hypot(dx, dy),
        mx = (dx / L) * SPEED * dt,
        my = (dy / L) * SPEED * dt;
      let moved = false;
      if (!B(me.x + mx, me.y)) {
        me.x += mx;
        moved = true;
      }
      if (!B(me.x, me.y + my)) {
        me.y += my;
        moved = true;
      }
      if (!moved) {
        route.length = 0;
        setTarget(null);
      }
      me.d = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0;
      me.m = moved ? 1 : 0;
      me.walk += dt;
      sendMove(false);
      wasMoving = true;
    } else {
      me.m = 0;
      if (wasMoving) {
        wasMoving = false;
        sendMove(true);
      }
    }
  }

  // remote lerp
  usePresence.getState().others.forEach((o) => {
    const k = 1 - Math.pow(0.0005, dt);
    o.x += (o.tx - o.x) * k;
    o.y += (o.ty - o.y) * k;
    if (o.m) o.walk += dt;
  });
}

export function frame(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  tick(dt);
  if (me.sc === 0) campusZone(now);
  else if (usePlayer.getState().entered) interiorZone(now);
  frameFns.forEach((fn) => {
    try {
      fn(now, dt);
    } catch (e) {
      console.error("[frame]", e);
    }
  });
  rafId = requestAnimationFrame(frame);
}

export function startLoop(): void {
  if (running) return;
  running = true;
  last = performance.now();
  rafId = requestAnimationFrame(frame);
}

export function stopLoop(): void {
  running = false;
  cancelAnimationFrame(rafId);
}
