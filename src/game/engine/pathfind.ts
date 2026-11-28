/**
 * Walking to a clicked point on the campus (spec §3): if the target is on the
 * other side of the arcade fence, find a route with A* on a 12-unit grid,
 * keeping 4 units from obstacles. No route found → walk to the front of the
 * gate, then straight through. Keyboard walking still stops at the fence.
 */
import { blocked, FENCE_X, GATE, R } from "@/game/world/geometry";
import { me, setTarget } from "./state";

const CELL = 12;
const MARGIN = 4;
const COLS = Math.ceil(1900 / CELL);
const ROWS = Math.ceil(1000 / CELL);

/** Waypoints still to visit after the current target. */
export const route: { x: number; y: number }[] = [];

const free = (cx: number, cy: number) => {
  const x = cx * CELL + CELL / 2;
  const y = cy * CELL + CELL / 2;
  // keep MARGIN units from obstacles by also testing a ring around the cell
  return !blocked(x, y) && !blocked(x + MARGIN, y) && !blocked(x - MARGIN, y) && !blocked(x, y + MARGIN) && !blocked(x, y - MARGIN);
};

/** A* (8 directions). Returns world waypoints or null. */
export function astar(from: { x: number; y: number }, to: { x: number; y: number }): { x: number; y: number }[] | null {
  const sx = Math.floor(from.x / CELL), sy = Math.floor(from.y / CELL);
  const tx = Math.floor(to.x / CELL), ty = Math.floor(to.y / CELL);
  const key = (x: number, y: number) => y * COLS + x;
  const g = new Map<number, number>([[key(sx, sy), 0]]);
  const prev = new Map<number, number>();
  const open: [number, number, number][] = [[Math.hypot(tx - sx, ty - sy), sx, sy]];
  const closed = new Set<number>();
  while (open.length && closed.size < 6000) {
    open.sort((a, b) => a[0] - b[0]);
    const [, x, y] = open.shift()!;
    const k = key(x, y);
    if (closed.has(k)) continue;
    closed.add(k);
    if (x === tx && y === ty) {
      const out: { x: number; y: number }[] = [];
      for (let c: number | undefined = k; c != null; c = prev.get(c)) out.unshift({ x: (c % COLS) * CELL + CELL / 2, y: Math.floor(c / COLS) * CELL + CELL / 2 });
      out[out.length - 1] = to;
      return out.filter((_, i) => i % 3 === 2 || i === out.length - 1);
    }
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++) {
        const nx = x + dx, ny = y + dy;
        if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
        const nk = key(nx, ny);
        if (closed.has(nk) || !(free(nx, ny) || (nx === tx && ny === ty))) continue;
        const ng = g.get(k)! + Math.hypot(dx, dy);
        if (ng >= (g.get(nk) ?? Infinity)) continue;
        g.set(nk, ng);
        prev.set(nk, k);
        open.push([ng + Math.hypot(tx - nx, ty - ny), nx, ny]);
      }
  }
  return null;
}

/** Click-to-walk entry point for the campus. */
export function walkTo(t: { x: number; y: number }): void {
  route.length = 0;
  const crosses = me.sc === 0 && (me.x - FENCE_X) * (t.x - FENCE_X) < 0;
  if (!crosses) return setTarget(t);
  const path = astar({ x: me.x, y: me.y }, t);
  const gy = (GATE.y1 + GATE.y2) / 2;
  const side = me.x < FENCE_X ? -1 : 1;
  const pts = path?.length ? path : [{ x: FENCE_X + side * (R + 20), y: gy }, { x: FENCE_X - side * (R + 20), y: gy }, t];
  setTarget(pts[0]);
  route.push(...pts.slice(1));
}

/** Called when the current target is reached; moves on to the next waypoint. */
export function nextWaypoint(): void {
  setTarget(route.shift() || null);
}
