/**
 * One series per day as thin bars (dataviz rules: single hue, rounded data end
 * on the baseline, 2 px gaps, quiet grid, hover/focus tooltip, table view).
 * Plain HTML, so it fits any width.
 */
import { useState } from "react";
import type { DayValue } from "./statsApi";

const ddmm = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;

export function DayChart({
  title,
  data,
  fmt = (n) => n.toLocaleString("vi-VN"),
  summary = "total",
}: {
  title: string;
  data: DayValue[];
  fmt?: (n: number) => string;
  /** "avg" for counts that must not be added up (e.g. active learners per day) */
  summary?: "total" | "avg";
}) {
  const [hover, setHover] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const max = Math.max(1, ...data.map((d) => d.value));
  const total = data.reduce((n, d) => n + d.value, 0);
  const sumText = summary === "avg" ? `Trung bình: ${fmt(Math.round(total / Math.max(1, data.length)))}/ngày` : `Tổng: ${fmt(total)}`;
  const every = Math.ceil(data.length / 7); // ≈ 7 date labels whatever the range
  const h = hover != null ? data[hover] : null;
  /** compact axis numbers: 147000 → "147k" */
  const short = (n: number) => (n >= 1000 ? `${Math.round(n / 1000)}k` : String(n));

  return (
    <section className="rounded-xl border border-[#E4E5F0] bg-white p-3">
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <h3 className="min-w-0 text-[14px] font-bold text-[#050349]">{title}</h3>
        <span className="shrink-0 whitespace-nowrap text-[12px] text-[#5B5A7A]">
          <b className="text-[#050349]">{sumText}</b>
          <button type="button" onClick={() => setTable(!table)} className="ml-2 underline underline-offset-2">
            {table ? "Biểu đồ" : "Bảng"}
          </button>
        </span>
      </div>
      {table ? (
        <div className="max-h-48 overflow-y-auto text-[12.5px]">
          <table className="w-full">
            <tbody>
              {data.map((d) => (
                <tr key={d.day} className="border-b border-[#EFF1F8]">
                  <td className="py-0.5 text-[#5B5A7A]">{ddmm(d.day)}</td>
                  <td className="py-0.5 text-right font-medium text-[#050349]">{fmt(d.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="relative">
          <div className="h-5 text-[12px] text-[#5B5A7A]" aria-live="polite">
            {h ? (
              <>
                {ddmm(h.day)}: <b className="text-[#050349]">{fmt(h.value)}</b>
              </>
            ) : (
              <span className="text-[#8A8FA8]">Rê chuột hoặc chạm vào cột để xem số</span>
            )}
          </div>
          <div className="flex">
          {/* y axis in its own column so labels never cover bars */}
          <div className="relative h-32 w-10 shrink-0 text-right text-[10.5px] text-[#8A8FA8]" aria-hidden="true">
            <span className="absolute right-1.5 top-0 leading-none">{short(max)}</span>
            <span className="absolute right-1.5 top-1/2 -translate-y-1/2 leading-none">{short(Math.round(max / 2))}</span>
          </div>
          <div className="relative flex h-32 min-w-0 flex-1 items-end gap-[2px] border-b border-[#D9DCE8]">
            {[0.5, 1].map((f) => (
              <div key={f} className="pointer-events-none absolute inset-x-0 border-t border-dashed border-[#EFF1F8]" style={{ bottom: `${f * 100}%` }} />
            ))}
            {data.map((d, i) => (
              <button
                key={d.day}
                type="button"
                aria-label={`${ddmm(d.day)}: ${fmt(d.value)}`}
                onMouseEnter={() => setHover(i)}
                onFocus={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                onClick={() => setHover(i)}
                className="group relative flex h-full min-w-0 flex-1 items-end justify-center"
              >
                <span
                  className={`block w-full max-w-[18px] rounded-t-[4px] ${hover === i ? "bg-[#EA0000]" : "bg-[#050349]"} ${d.value ? "" : "opacity-0"}`}
                  style={{ height: `${(d.value / max) * 100}%`, minHeight: d.value ? 2 : 0 }}
                />
              </button>
            ))}
          </div>
          </div>
          <div className="mt-1 flex gap-[2px] pl-10 text-[10.5px] text-[#8A8FA8]">
            {data.map((d, i) => (
              <span key={d.day} className="min-w-0 flex-1 overflow-visible whitespace-nowrap text-center">
                {i % every === 0 ? ddmm(d.day) : ""}
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
