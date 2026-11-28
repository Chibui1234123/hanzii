import { describe, it, expect } from "vitest";
import { syncDiff, applyLive, type Seen } from "./peer-merge";

const st = (q: number, x = 0) => ({ q, x, y: 0 });

describe("presence merge rules", () => {
  it("reports joins and leaves, never myself", () => {
    const seen: Seen = new Map();
    let ch = syncDiff(seen, { me: [st(1)], b: [st(1)] }, "me");
    expect(ch.joined.map((p) => p.peer)).toEqual(["b"]);
    ch = syncDiff(seen, { me: [st(2)] }, "me");
    expect(ch.left.map((p) => p.peer)).toEqual(["b"]);
    expect(seen.size).toBe(0);
  });

  it("live broadcast state wins over a lagging presence copy", () => {
    const seen: Seen = new Map();
    syncDiff(seen, { b: [st(1, 10)] }, "me");
    expect(applyLive(seen, "b", st(5, 50), "me")?.presence?.x).toBe(50);
    const ch = syncDiff(seen, { b: [st(3, 30)] }, "me"); // old track arrives late
    expect(ch.updated).toHaveLength(0);
    expect(seen.get("b")?.x).toBe(50);
    expect(syncDiff(seen, { b: [st(9, 90)] }, "me").updated).toHaveLength(1);
  });

  it("ignores live state from unknown peers, myself, or older sequence", () => {
    const seen: Seen = new Map();
    expect(applyLive(seen, "b", st(1), "me")).toBeNull();
    syncDiff(seen, { b: [st(4)] }, "me");
    expect(applyLive(seen, "b", st(4), "me")).toBeNull();
    expect(applyLive(seen, "b", st(2), "me")).toBeNull();
    expect(applyLive(seen, "me", st(9), "me")).toBeNull();
  });
});
