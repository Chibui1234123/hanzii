/** Admin → Học viên: search (username, email or payment code), paging; row → detail (read-only, step 1). */
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { adminUsers, type AdminUserRow } from "./statsApi";
import { UserDetail } from "./UserDetail";

const PAGE = 30;
const dmy = (t: string | null) => (t ? new Date(t).toLocaleDateString("vi-VN") : "–");

export function Users() {
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [rows, setRows] = useState<AdminUserRow[] | null>(null);
  const [err, setErr] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  const load = useCallback(async () => {
    setErr("");
    setRows(null);
    try {
      setRows(await adminUsers(query, PAGE, page * PAGE));
    } catch (e) {
      setErr((e as Error).message);
      setRows([]);
    }
  }, [query, page]);
  useEffect(() => {
    void load();
  }, [load]);

  if (open) return <UserDetail uid={open} onBack={() => setOpen(null)} />;
  const total = rows?.[0] ? Number(rows[0].total_count) : 0;
  const search = (e: FormEvent) => {
    e.preventDefault();
    setPage(0);
    setQuery(q.trim());
  };

  return (
    <div className="space-y-2.5 text-[13px]">
      <form onSubmit={search} className="flex flex-wrap gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tên đăng nhập, email hoặc mã chuyển khoản" className="min-w-0 flex-1 rounded-lg border-2 border-[#E4E5F0] px-2.5 py-1.5" />
        <button type="submit" className="rounded-lg bg-[#050349] px-3 py-1.5 font-bold text-white">Tìm</button>
      </form>
      {err && <p className="text-[#C8102E]">{err}</p>}
      {rows === null ? (
        <p className="text-[#8A8FA8]">Đang tải…</p>
      ) : !rows.length ? (
        <p className="text-[#8A8FA8]">{query ? "Không tìm thấy học viên." : "Chưa có học viên."}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left">
            <thead className="text-[12px] text-[#5B5A7A]">
              <tr className="border-b border-[#E4E5F0]">
                <th className="py-1.5 font-semibold">Học viên</th>
                <th className="py-1.5 font-semibold">Ngày đăng ký</th>
                <th className="py-1.5 font-semibold">Đăng nhập gần nhất</th>
                <th className="py-1.5 text-right font-semibold">Điểm</th>
                <th className="py-1.5 text-right font-semibold">Điểm tuần</th>
                <th className="py-1.5 pl-3 font-semibold">Thẻ</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.uid} onClick={() => setOpen(r.uid)} className="cursor-pointer border-b border-[#EFF1F8] hover:bg-[#F6F4EF]">
                  <td className="py-1.5">
                    <b className="text-[#050349]">{r.username || "?"}</b>
                    {r.is_admin && <span className="ml-1.5 rounded bg-[#E2B14A] px-1.5 text-[11px] font-bold text-[#050349]">Quản trị</span>}
                    <span className="block text-[11.5px] text-[#8A8FA8]">{r.email}</span>
                  </td>
                  <td className="py-1.5">{dmy(r.created_at)}</td>
                  <td className="py-1.5">{dmy(r.last_sign_in_at)}</td>
                  <td className="py-1.5 text-right tabular-nums">{r.total_points}</td>
                  <td className="py-1.5 text-right tabular-nums">{r.week_points}</td>
                  <td className="py-1.5 pl-3">{r.card ? "✓ Thẻ" : r.web_until ? "Gói web" : "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {total > PAGE && (
        <div className="flex items-center gap-2">
          <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)} className="rounded-full border border-[#E4E5F0] px-3 py-1 font-semibold disabled:opacity-40">‹ Trước</button>
          <span className="text-[#5B5A7A]">
            Trang {page + 1} / {Math.ceil(total / PAGE)} · {total} học viên
          </span>
          <button type="button" disabled={(page + 1) * PAGE >= total} onClick={() => setPage(page + 1)} className="rounded-full border border-[#E4E5F0] px-3 py-1 font-semibold disabled:opacity-40">Sau ›</button>
        </div>
      )}
    </div>
  );
}
