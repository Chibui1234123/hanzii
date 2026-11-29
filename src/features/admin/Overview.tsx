/**
 * Admin → Tổng quan: the 5 key numbers (with change vs the previous period),
 * secondary numbers, and daily charts for sign-ups, active learners, revenue.
 * Admin accounts are left out by the server functions (008_admin.sql).
 */
import { useCallback, useEffect, useState } from "react";
import { usePresence } from "@/stores/presence";
import { vndOf } from "@/lib/price";
import { DayChart } from "./DayChart";
import { statsOverview, statsSeries, type DayValue, type Overview as O } from "./statsApi";

const RANGES = [7, 30, 90] as const;

function Kpi({ label, value, prev, hint, warn }: { label: string; value: string; prev?: { now: number; before: number; what: string }; hint?: string; warn?: boolean }) {
  let delta = null;
  if (prev) {
    const d = prev.now - prev.before;
    delta = (
      <span className={`text-[11.5px] font-semibold ${d > 0 ? "text-[#1F7A4D]" : d < 0 ? "text-[#C8102E]" : "text-[#8A8FA8]"}`}>
        {d > 0 ? "▲" : d < 0 ? "▼" : "•"} {Math.abs(d).toLocaleString("vi-VN")} so với {prev.what}
      </span>
    );
  }
  return (
    <div className={`rounded-xl p-3 ${warn ? "bg-[#FFF1E6]" : "bg-[#F6F4EF]"}`}>
      <div className="text-[12px] text-[#5B5A7A]">{label}</div>
      <div className="mt-0.5 text-[22px] font-bold leading-tight text-[#050349]">{value}</div>
      {delta}
      {hint && <div className="text-[11.5px] text-[#8A8FA8]">{hint}</div>}
    </div>
  );
}

export function Overview() {
  const [o, setO] = useState<O | null>(null);
  const [days, setDays] = useState<(typeof RANGES)[number]>(30);
  const [series, setSeries] = useState<Record<string, DayValue[]>>({});
  const [err, setErr] = useState("");
  const online = usePresence((s) => s.online);

  const load = useCallback(async () => {
    setErr("");
    try {
      const [ov, su, ac, rv] = await Promise.all([statsOverview(), statsSeries("signups", days), statsSeries("active", days), statsSeries("revenue", days)]);
      setO(ov);
      setSeries({ su, ac, rv });
    } catch (e) {
      setErr((e as Error).message);
    }
  }, [days]);
  useEffect(() => {
    void load();
  }, [load]);

  if (err) return <p className="text-[13px] text-[#C8102E]">{err}</p>;
  if (!o) return <p className="text-[13px] text-[#8A8FA8]">Đang tải…</p>;
  const conv = o.accounts ? Math.round((o.card_holders / o.accounts) * 1000) / 10 : 0;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-2">
        <Kpi label="Học viên hoạt động hôm nay" value={String(o.active_today)} prev={{ now: o.active_today, before: o.active_yesterday, what: "hôm qua" }} />
        <Kpi label="Đăng ký mới (7 ngày)" value={String(o.new_7d)} prev={{ now: o.new_7d, before: o.new_prev_7d, what: "7 ngày trước" }} hint={`Hôm nay: ${o.new_today}`} />
        <Kpi label="Thẻ học viên" value={String(o.card_holders)} hint={`Chuyển đổi: ${conv}% tài khoản`} />
        <Kpi label="Doanh thu (7 ngày)" value={vndOf(o.revenue_7d)} prev={{ now: o.revenue_7d, before: o.revenue_prev_7d, what: "7 ngày trước" }} />
        <Kpi label="Thanh toán đang chờ" value={String(o.payments_waiting)} warn={o.payments_waiting > 0} hint={o.payments_waiting ? "Xem tab Thanh toán" : "Không có"} />
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-2 text-[13px]">
        <Kpi label="Tổng tài khoản" value={String(o.accounts)} />
        <Kpi label="Hoạt động 7 ngày" value={String(o.active_7d)} />
        <Kpi label="Đang online" value={/^\d+/.exec(online)?.[0] ?? "–"} hint="Tính cả bạn" />
        <Kpi label="Tổng doanh thu" value={vndOf(o.revenue_total)} />
      </div>
      <div className="flex items-center gap-1.5 text-[12.5px]" role="group" aria-label="Khoảng thời gian">
        <span className="text-[#5B5A7A]">Biểu đồ:</span>
        {RANGES.map((r) => (
          <button key={r} type="button" onClick={() => setDays(r)} aria-pressed={days === r} className={`rounded-full px-2.5 py-1 font-semibold ${days === r ? "bg-[#050349] text-white" : "border border-[#E4E5F0] text-[#3D3E5C]"}`}>
            {r} ngày
          </button>
        ))}
        <button type="button" onClick={() => void load()} className="ml-auto rounded-full border border-[#E4E5F0] px-2.5 py-1 font-semibold">Tải lại</button>
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-2">
        <DayChart title="Đăng ký mới mỗi ngày" data={series.su || []} />
        <DayChart title="Học viên hoạt động mỗi ngày" data={series.ac || []} summary="avg" />
        <DayChart title="Doanh thu mỗi ngày" data={series.rv || []} fmt={vndOf} />
      </div>
      <p className="text-[11.5px] text-[#8A8FA8]">Không tính tài khoản quản trị. "Hoạt động" = có ít nhất một lần nhận điểm trong ngày (dữ liệu từ 28/11). Giờ Việt Nam.</p>
    </div>
  );
}
