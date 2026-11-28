/** Listening exercises show the Vietnamese meaning under each choice (29/11). */
import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("@/services/tts", () => ({ speak: () => {} }));
vi.mock("@/stores/gm", () => ({ useGm: { getState: () => ({ cardOwn: () => {} }) } }));

const { ExRuleQ } = await import("./ExRuleQ");
const { ExListen } = await import("./ExWords");
const { GT_LESSONS } = await import("@/data/gt-data");

const ctx = { S: { answered: false }, refs: { current: { opts: [] } }, resolve: () => {}, advance: () => {}, bumpListen: () => {} } as never;

describe("meaning under listening choices", () => {
  it("'Nghe và chọn câu đúng' — the greeting question from the screenshot", () => {
    const rule = GT_LESSONS[1].grammar.find((g) => g.t === "Chào theo người và theo buổi")!;
    const html = renderToStaticMarkup(<ExRuleQ e={{ t: "ruleq", r: rule, g: 1 } as never} ctx={ctx} />);
    for (const [zh, vi] of [
      ["早上好", "chào buổi sáng"],
      ["晚上好", "chào buổi tối"],
      ["大家好", "chào mọi người"],
      ["您好", "chào ông / bà (lịch sự)"],
    ]) {
      expect(html).toContain(zh);
      expect(html).toContain(vi);
    }
  });

  it("'Nghe và chọn chữ đúng' — each word shows its meaning", () => {
    const w = GT_LESSONS[1].words[0] as [string, string, string];
    const html = renderToStaticMarkup(<ExListen e={{ t: "listen", w } as never} ctx={ctx} />);
    expect(html).toContain(w[0]);
    expect(html).toContain(w[2]);
  });
});
