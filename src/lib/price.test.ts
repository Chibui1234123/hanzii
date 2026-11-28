import { describe, expect, it } from "vitest";
import { cardPriceText, nhCardPrice, perLessonText } from "./price";
import { vnTime } from "./time";

const launchEnd = vnTime(2026, 12, 1);

describe("card price by date (spec §6.5)", () => {
  it("is 49.000đ with struck 99.000đ before 1/12 VN, discount ignored", () => {
    const t = launchEnd - 60_000;
    expect(nhCardPrice({ t })).toMatchObject({ amount: 49000, was: 99000, early: true, disc: false });
    expect(nhCardPrice({ t, disc: true }).amount).toBe(49000);
    expect(cardPriceText(t)).toBe("49.000đ");
    expect(perLessonText(t)).toBe("900đ");
  });

  it("counts launch days left", () => {
    expect(nhCardPrice({ t: vnTime(2026, 11, 23, 10) }).daysLeft).toBe(8);
  });

  it("is 99.000đ from 1/12 00:00 VN and 79.000đ with CAMPUS20", () => {
    expect(nhCardPrice({ t: launchEnd })).toMatchObject({ amount: 99000, early: false });
    expect(nhCardPrice({ t: launchEnd, disc: true })).toMatchObject({ amount: 79000, was: 99000, disc: true });
  });
});
