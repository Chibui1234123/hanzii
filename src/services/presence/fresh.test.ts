import { describe, it, expect } from "vitest";
import { isFresh } from "./fresh";

describe("isFresh (one-off presence events)", () => {
  it("first sight only records, so an old emote never replays", () => {
    expect(isFresh("p1", "a", 100)).toBe(false);
    expect(isFresh("p1", "a", 100)).toBe(false);
  });
  it("plays each newer event once, ignores repeats and late older copies", () => {
    isFresh("p2", "a", undefined);
    expect(isFresh("p2", "a", 200)).toBe(true);
    expect(isFresh("p2", "a", 200)).toBe(false);
    expect(isFresh("p2", "a", 150)).toBe(false);
    expect(isFresh("p2", "a", 300)).toBe(true);
  });
  it("keeps kinds and senders apart", () => {
    isFresh("p3", "a", 0);
    isFresh("p3", "s", 0);
    isFresh("p4", "a", 0);
    expect(isFresh("p3", "a", 10)).toBe(true);
    expect(isFresh("p3", "s", 10)).toBe(true);
    expect(isFresh("p4", "a", 10)).toBe(true);
  });
});
