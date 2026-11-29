/** Daily bar chart: one bar per day, total, labels, accessible names. */
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { DayChart } from "./DayChart";

const data = Array.from({ length: 30 }, (_, i) => ({ day: `2026-11-${String(i + 1).padStart(2, "0")}`, value: i === 29 ? 49000 : i % 3 }));

describe("DayChart", () => {
  it("one bar per day with an accessible label, total in the header", () => {
    const html = renderToStaticMarkup(<DayChart title="Doanh thu mỗi ngày" data={data} fmt={(n) => `${n}đ`} />);
    expect(html).toContain("Doanh thu mỗi ngày");
    expect((html.match(/aria-label="\d\d\/11: /g) || []).length).toBe(30);
    expect(html).toContain('aria-label="30/11: 49000đ"');
    const total = data.reduce((n, d) => n + d.value, 0);
    expect(html).toContain(`${total}đ`);
  });

  it("about 7 date labels whatever the range", () => {
    const html = renderToStaticMarkup(<DayChart title="x" data={data} />);
    const labels = html.match(/>\d\d\/11</g) || [];
    expect(labels.length).toBeGreaterThanOrEqual(5);
    expect(labels.length).toBeLessThanOrEqual(8);
  });

  it("empty days draw no visible bar; all-zero data does not divide by zero", () => {
    const html = renderToStaticMarkup(<DayChart title="x" data={data.map((d) => ({ ...d, value: 0 }))} />);
    expect(html).not.toContain("NaN");
    expect(html).toContain("opacity-0");
  });
});
