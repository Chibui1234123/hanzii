/** Every choice in the listening exercises has a Vietnamese meaning (29/11). */
import { describe, expect, it } from "vitest";
import { GT_LESSONS } from "./gt-data";
import "./gt-drafts";
import { viOf } from "./listen-meanings";

type Lesson = { words?: string[][]; rules?: { ex?: (string | undefined)[][] }[]; grammar?: { ex?: (string | undefined)[][] }[] };

describe("listening choice meanings", () => {
  it("covers every choice of 'Nghe và chọn câu đúng' (rules + grammar) in all lessons", () => {
    const L = GT_LESSONS as unknown as Record<string, Lesson>;
    const missing: string[] = [];
    for (const n of Object.keys(L))
      for (const r of [...(L[n].grammar || []), ...(L[n].rules || [])])
        for (const t of r.ex || []) {
          if (!t[0] || (t[2] && !t[2].startsWith("→"))) continue;
          if (!viOf(t[0])) missing.push(`${n}:${t[0]}`);
        }
    expect(missing).toEqual([]);
  });

  it("covers every vocabulary word", () => {
    const L = GT_LESSONS as unknown as Record<string, Lesson>;
    const missing = Object.keys(L).flatMap((n) => (L[n].words || []).filter((w) => !viOf(w[0])).map((w) => w[0]));
    expect(missing).toEqual([]);
  });

  it("phrases from the screenshot and punctuation variants", () => {
    expect(viOf("早上好")).toBeTruthy();
    expect(viOf("晚上好")).toBeTruthy();
    expect(viOf("大家好")).toBeTruthy();
    expect(viOf("您好")).toBeTruthy();
    expect(viOf("在哪儿？")).toBe("ở đâu?");
    expect(viOf("一杯水")).toBe("một cốc nước");
    expect(viOf("không có")).toBe("");
  });
});
