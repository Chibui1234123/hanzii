import { describe, it, expect } from "vitest";
import { absorb } from "./absorb";
import { usePresence } from "@/stores/presence";
import { W, H } from "@/game/world/geometry";

describe("absorb clamps every peer value (spec §18.2)", () => {
  it("a new peer with hostile values is cleaned", () => {
    absorb(
      {
        peer: "bad:1",
        presence: { x: 999999, y: -5000, n: "X".repeat(50), c: "evil", d: 42, sc: 9, seat: 99, h: 7, p: 1e12, b: -5, vip: "yes", ac: "1,2" } as never,
      },
      true,
    );
    const o = usePresence.getState().others.get("bad:1")!;
    expect([o.x, o.y, o.tx, o.ty]).toEqual([W, 0, W, 0]);
    expect(o.n).toHaveLength(20);
    expect(o.sc).toBe(0);
    expect(o.seat).toBe(-1);
    expect(o.p).toBe(1000000);
    expect(o.vip).toBe(false);
    expect(o.ac).toBe("0,0,0,0");
    usePresence.getState().others.delete("bad:1");
  });

  it("an existing peer moving off the map stays inside", () => {
    absorb({ peer: "bad:2", presence: { x: 10, y: 10 } }, true);
    absorb({ peer: "bad:2", presence: { x: -1, y: 1e9 } });
    const o = usePresence.getState().others.get("bad:2")!;
    expect([o.tx, o.ty]).toEqual([0, H]);
    usePresence.getState().others.delete("bad:2");
  });
});
