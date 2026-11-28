import { describe, expect, it } from "vitest";
import { mult, speedLevel, ticketsFor, pickSlice, WHEEL } from "./rules";

describe("60-second rules (spec §13.2)", () => {
  it("multiplier x1..x4 every 3 correct in a row", () => {
    expect([0, 2, 3, 5, 6, 8, 9, 30].map(mult)).toEqual([1, 1, 2, 2, 3, 3, 4, 4]);
  });
  it("speed level every 15 s, max 3", () => {
    expect([0, 14.9, 15, 30, 45, 59].map(speedLevel)).toEqual([0, 0, 1, 2, 3, 3]);
  });
  it("tickets = floor(score / 50)", () => {
    expect([0, 49, 50, 149, 150].map(ticketsFor)).toEqual([0, 0, 1, 2, 3]);
  });
});

describe("lucky wheel weights (spec §13.6)", () => {
  it("weights sum to 100 and simulated odds match", () => {
    expect(WHEEL.reduce((a, s) => a + s.w, 0)).toBe(100);
    const n = 100000;
    const cnt = new Array(WHEEL.length).fill(0);
    let seed = 42;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < n; i++) cnt[pickSlice(rnd())]++;
    cnt.forEach((c, i) => expect(Math.abs(c / n - WHEEL[i].w / 100)).toBeLessThan(0.01));
  });
});
