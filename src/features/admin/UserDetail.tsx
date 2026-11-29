/** Admin → Học viên → one learner (read-only, step 1): profile, card, activity, point history, payments. */
import { useEffect, useState } from "react";
import { vndOf } from "@/lib/price";
import { adminUser, userLedger, userPayments, type LedgerRow } from "./statsApi";

const when = (t: unknown) => (t ? new Date(String(t)).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" }) : "–");
const PAY: Record<string, string> = { pending: "Chờ xác nhận", confirmed: "Đã xác nhận", rejected: "Từ chối" };

export function UserDetail({ uid, onBack }: { uid: string; onBack: () => void }) {
  const [u, setU] = useState<Record<string, unknown> | null>(null);
  const [ledger, setLedger] = useState<LedgerRow[]>([]);
  const [pays, setPays] = useState<Awaited<ReturnType<typeof userPayments>>>([]);
  const [err, setErr] = useState("");

  useEffect(() => {
    Promise.all([adminUser(uid), userLedger(uid), userPayments(uid)])
      .then(([a, b, c]) => {
        setU(a);
        setLedger(b);
        setPays(c);
      })
      .catch((e: Error) => setErr(e.message));
  }, [uid]);

  const facts: [string, string][] = u
    ? [
        ["Email", String(u.email ?? "–")],
        ["Ngày đăng ký", when(u.created_at)],
        ["Đăng nhập gần nhất", when(u.last_sign_in_at)],
        ["Mã chuyển khoản", String(u.pay_ref ?? "–")],
        ["Tổng điểm", String(u.total_points)],
        [`Điểm tuần (${u.week ?? "–"})`, String(u.week_points)],
        ["Thẻ học viên", u.card ? `✓ từ ${when(u.card_at)} (${u.card_code ?? ""})` : "Chưa có"],
        ["Gói web", u.web_until ? `đến ${when(u.web_until)}` : "Không"],
        ["Số lần nhận điểm", String(u.awards)],
        ["Số ngày có học", String(u.active_days)],
        ["Nhận điểm gần nhất", when(u.last_award_at)],
        ["Nhóm học", String(u.group_code || "–")],
      ]
    : [];

  return (
    <div className="space-y-3 text-[13px]">
      <button type="button" onClick={onBack} className="rounded-full border border-[#E4E5F0] px-3 py-1 font-semibold">‹ Danh sách học viên</button>
      {err && <p className="text-[#C8102E]">{err}</p>}
      {!u && !err && <p className="text-[#8A8FA8]">Đang tải…</p>}
      {u && (
        <>
          <h3 className="text-[17px] font-bold text-[#050349]">
            {String(u.username ?? "?")}
            {u.is_admin ? <span className="ml-2 rounded bg-[#E2B14A] px-1.5 text-[11px] text-[#050349]">Quản trị</span> : null}
          </h3>
          <dl className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-x-4 gap-y-1">
            {facts.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-2 border-b border-[#EFF1F8] py-1">
                <dt className="text-[#8A8FA8]">{k}</dt>
                <dd className="text-right font-medium text-[#050349] [overflow-wrap:anywhere]">{v}</dd>
              </div>
            ))}
          </dl>
          <section>
            <h4 className="mb-1 font-bold text-[#050349]">Thanh toán ({pays.length})</h4>
            {!pays.length ? (
              <p className="text-[#8A8FA8]">Chưa có.</p>
            ) : (
              <ul className="space-y-1">
                {pays.map((p) => (
                  <li key={p.id} className="flex flex-wrap gap-x-3">
                    <span>{when(p.created_at)}</span>
                    <b>{vndOf(p.amount)}</b>
                    <span>{PAY[p.status] || p.status}</span>
                    {p.note && <span className="text-[#8A8FA8]">{p.note}</span>}
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section>
            <h4 className="mb-1 font-bold text-[#050349]">Lịch sử điểm (mới nhất, tối đa 200)</h4>
            <div className="max-h-72 overflow-y-auto rounded-lg border border-[#E4E5F0]">
              <table className="w-full text-left text-[12.5px]">
                <tbody>
                  {ledger.map((l, i) => (
                    <tr key={i} className={`border-b border-[#EFF1F8] ${l.void ? "line-through opacity-50" : ""}`}>
                      <td className="px-2 py-1 text-[#5B5A7A]">{when(l.at)}</td>
                      <td className="px-2 py-1 font-mono text-[#3D3E5C] [overflow-wrap:anywhere]">{l.key}</td>
                      <td className="px-2 py-1 text-right font-bold text-[#050349]">
                        +{l.amount}
                        {l.mul > 1 ? " (x2)" : ""}
                      </td>
                    </tr>
                  ))}
                  {!ledger.length && (
                    <tr>
                      <td className="px-2 py-2 text-[#8A8FA8]">Chưa có điểm nào (lịch sử chi tiết có từ 28/11).</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
