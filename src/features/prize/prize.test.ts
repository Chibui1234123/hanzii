import { describe, expect, it } from "vitest";
import { rankPrize } from "./split";
import { prizeState } from "./state";
import { verifyCode } from "./verify";
import { localTime } from "@/lib/time";

const row = (id: string, wp: number) => ({ id, name: id, wp });

describe("prize split (spec §16)", () => {
  it("pays 300k/200k/100k without ties", () => {
    const r = rankPrize([row("a", 50), row("b", 90), row("c", 70), row("d", 10)]);
    expect(r.map((x) => [x.id, x.rank, x.money])).toEqual([
      ["b", 1, 300000],
      ["c", 2, 200000],
      ["a", 3, 100000],
      ["d", 4, 0],
    ]);
  });

  it("two tied first share 250k each, next is third 100k", () => {
    const r = rankPrize([row("a", 90), row("b", 90), row("c", 70)]);
    expect(r.map((x) => [x.rank, x.money])).toEqual([
      [1, 250000],
      [1, 250000],
      [3, 100000],
    ]);
  });

  it("two tied third get 50k each", () => {
    const r = rankPrize([row("a", 90), row("b", 80), row("c", 70), row("d", 70)]);
    expect(r.slice(2).map((x) => x.money)).toEqual([50000, 50000]);
  });

  it("ignores rows with no points", () => {
    expect(rankPrize([row("a", 0)])).toEqual([]);
  });
});

describe("prize state by date", () => {
  it("switches at the right moments", () => {
    expect(prizeState(localTime(2026, 11, 29, 23, 59))).toBe("before");
    expect(prizeState(localTime(2026, 11, 30, 0, 0))).toBe("live");
    expect(prizeState(localTime(2026, 12, 6, 23, 59))).toBe("live");
    expect(prizeState(localTime(2026, 12, 7, 0, 0))).toBe("result");
    expect(prizeState(localTime(2026, 12, 14, 0, 0))).toBe("hidden");
  });

  it("verification code is stable, 6 chars", () => {
    const c = verifyCode("abc-123", "2026-W49");
    expect(c).toMatch(/^[A-Z2-9]{6}$/);
    expect(verifyCode("abc-123", "2026-W49")).toBe(c);
    expect(verifyCode("abc-124", "2026-W49")).not.toBe(c);
  });
});
