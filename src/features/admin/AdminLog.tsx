/** Admin → Nhật ký: every admin action (confirm / reject payment, make code…), newest first. */
import { useEffect, useState } from "react";
import { adminLog, adminUsers, type LogRow } from "./statsApi";

const ACTION: Record<string, string> = {
  confirm_payment: "Xác nhận thanh toán",
  reject_payment: "Từ chối thanh toán",
  make_code: "Tạo mã kích hoạt",
};
const when = (t: string) => new Date(t).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" });

export function AdminLog() {
  const [rows, setRows] = useState<LogRow[] | null>(null);
  const [names, setNames] = useState<Record<string, string>>({});
  const [err, setErr] = useState("");

  useEffect(() => {
    Promise.all([adminLog(), adminUsers("", 200, 0)])
      .then(([log, users]) => {
        setRows(log);
        setNames(Object.fromEntries(users.map((u) => [u.uid, u.username || u.email || "?"])));
      })
      .catch((e: Error) => {
        setErr(e.message);
        setRows([]);
      });
  }, []);

  const who = (id: string | null) => (id ? names[id] || id.slice(0, 8) : "Hệ thống");
  const detail = (d: Record<string, unknown>) =>
    Object.entries(d || {})
      .map(([k, v]) => `${k}: ${typeof v === "object" ? JSON.stringify(v) : String(v)}`)
      .join(" · ");

  return (
    <div className="space-y-2 text-[13px]">
      {err && <p className="text-[#C8102E]">{err}</p>}
      {rows === null ? (
        <p className="text-[#8A8FA8]">Đang tải…</p>
      ) : !rows.length ? (
        <p className="text-[#8A8FA8]">Chưa có hoạt động quản trị nào.</p>
      ) : (
        <ul className="divide-y divide-[#EFF1F8]">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-wrap gap-x-3 gap-y-0.5 py-1.5">
              <span className="text-[#8A8FA8]">{when(r.at)}</span>
              <b className="text-[#050349]">{who(r.admin)}</b>
              <span>{ACTION[r.action] || r.action}</span>
              {r.target && <span className="text-[#5B5A7A]">→ {who(r.target)}</span>}
              <span className="w-full font-mono text-[11.5px] text-[#8A8FA8] [overflow-wrap:anywhere]">{detail(r.detail)}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="text-[11.5px] text-[#8A8FA8]">200 hoạt động mới nhất.</p>
    </div>
  );
}
