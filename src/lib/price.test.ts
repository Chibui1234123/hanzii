import { describe, expect, it } from "vitest";
import { cardPriceText, discAllowed, nhCardPrice, nhPriceLine, perLessonText } from "./price";
import { vnTime } from "./time";

describe("card price (spec §6.5; 49.000đ launch price removed 30/11)", () => {
  it("is 99.000đ at any date, also before 1/12", () => {
    for (const t of [vnTime(2026, 11, 23, 10), vnTime(2026, 11, 30, 23), vnTime(2026, 12, 1), vnTime(2027, 3, 1)]) {
      expect(nhCardPrice({ t })).toEqual({ amount: 99000, disc: false });
      expect(cardPriceText(t)).toBe("99.000đ");
    }
  });

  it("is 79.000đ with CAMPUS20, which can always be used", () => {
    expect(discAllowed()).toBe(true);
    expect(nhCardPrice({ disc: true })).toEqual({ amount: 79000, was: 99000, disc: true });
  });

  it("per-lesson text and price line never mention 49.000đ", () => {
    expect(perLessonText()).toBe("1.800đ");
    expect(nhPriceLine()).not.toMatch(/49\.000|mở màn/);
    expect(nhPriceLine()).toContain("99.000đ");
    expect(nhPriceLine()).toContain("79.000đ");
  });
});
