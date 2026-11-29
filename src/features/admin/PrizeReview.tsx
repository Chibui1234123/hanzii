/**
 * Admin → Giải tuần: top 10 of a week (admins left out) with warning flags:
 * a day with more than 300 points, or more than 20 awards in one minute.
 * Verify codes (spec §16) let the admin check a winner's Fanpage message.
 */
import { useEffect, useState } from "react";
import { wkId } from "@/lib/helpers";
import { PRIZE } from "../prize/state";
import { verifyCode } from "../prize/verify";
import { prizeReview, type PrizeRow } from "./statsApi";

export function PrizeReview({ onOpenUser }: { onOpenUser: (uid: string) => void }) {
  const weeks = Array.from(new Set([PRIZE.week, wkId()]));
  const [wk, setWk] = useState(weeks[0]);
  const [rows, setRows] = useState<PrizeRow[] | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    setRows(null);
    setErr("");
    prizeReview(wk)
      .then(setRows)
      .catch((e: Error) => {
        setErr(e.message);
        setRows([]);
      });
  }, [wk]);

  return (
    <div className="space-y-2.5 text-[13px]">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[#5B5A7A]">Tuần:</span>
        {weeks.map((w) => (
          <button key={w} type="button" onClick={() => setWk(w)} aria-pressed={wk === w} className={`rounded-full px-2.5 py-1 font-semibold ${wk === w ? "bg-[#050349] text-white" : "border border-[#E4E5F0]"}`}>
            {w}
            {w === PRIZE.week ? " (tuần giải)" : ""}
          </button>
        ))}
      </div>
      {err && <p className="text-[#C8102E]">{err}</p>}
      {rows === null ? (
        <p className="text-[#8A8FA8]">Đang tải…</p>
      ) : !rows.length ? (
        <p className="text-[#8A8FA8]">Chưa có ai có điểm trong tuần này.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-left">
            <thead className="text-[12px] text-[#5B5A7A]">
              <tr className="border-b border-[#E4E5F0]">
                <th className="py-1.5">#</th>
                <th className="py-1.5">Học viên</th>
                <th className="py-1.5 text-right">Điểm tuần</th>
                <th className="py-1.5 text-right">Lần nhận điểm</th>
                <th className="py-1.5 pl-3">Ngày nhiều nhất</th>
                <th className="py-1.5">Cảnh báo</th>
                <th className="py-1.5">Mã xác minh</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.uid} className="border-b border-[#EFF1F8]">
                  <td className="py-1.5 font-bold">{i + 1}</td>
                  <td className="py-1.5">
                    <button type="button" onClick={() => onOpenUser(r.uid)} className="font-bold text-[#050349] underline underline-offset-2">
                      {r.username || "?"}
                    </button>
                  </td>
                  <td className="py-1.5 text-right tabular-nums">{r.wp}</td>
                  <td className="py-1.5 text-right tabular-nums">{r.awards}</td>
                  <td className="py-1.5 pl-3">{r.best_day ? `${new Date(r.best_day).toLocaleDateString("vi-VN")}: ${r.best_day_points}` : "–"}</td>
                  <td className="py-1.5">
                    {r.flag_day && <span className="mr-1 rounded bg-[#FCEBEB] px-1.5 text-[11.5px] font-semibold text-[#A32D2D]">⚠ &gt;300 điểm/ngày</span>}
                    {r.flag_burst && <span className="rounded bg-[#FCEBEB] px-1.5 text-[11.5px] font-semibold text-[#A32D2D]">⚠ {r.max_per_minute} lần/phút</span>}
                    {!r.flag_day && !r.flag_burst && <span className="text-[#1F7A4D]">✓ Bình thường</span>}
                  </td>
                  <td className="py-1.5 font-mono font-bold text-[#A61E22]">{verifyCode(r.uid, wk)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-[11.5px] text-[#8A8FA8]">Không tính tài khoản quản trị. Bấm tên để xem lịch sử điểm trước khi trao giải.</p>
    </div>
  );
}
