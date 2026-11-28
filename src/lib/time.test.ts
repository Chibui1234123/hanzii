import { describe, expect, it } from "vitest";
import { daysLeft, isoWeek, vnParts, vnTime } from "./time";

describe("time helpers", () => {
  it("builds Vietnam wall-clock moments", () => {
    const t = vnTime(2026, 12, 1);
    expect(new Date(t).toISOString()).toBe("2026-11-30T17:00:00.000Z");
    expect(vnParts(t)).toEqual({ y: 2026, m: 12, d: 1, h: 0 });
  });

  it("counts days left rounded up", () => {
    const end = vnTime(2026, 12, 1);
    expect(daysLeft(end, end - 1)).toBe(1);
    expect(daysLeft(end, end - 86400000 * 2.5)).toBe(3);
    expect(daysLeft(end, end + 5)).toBe(0);
  });

  it("gives ISO week ids", () => {
    expect(isoWeek(new Date(2026, 10, 30, 0, 0).getTime())).toBe("2026-W49");
    expect(isoWeek(new Date(2026, 11, 6, 23, 59).getTime())).toBe("2026-W49");
    expect(isoWeek(new Date(2026, 11, 7, 0, 0).getTime())).toBe("2026-W50");
    expect(isoWeek(new Date(2026, 10, 29, 23, 59).getTime())).toBe("2026-W48");
  });
});
