/**
 * Admin → Thanh toán (plan 22.5): pending transfer confirmations first.
 * "Xác nhận" gives the card at once; "Từ chối" closes the request with a note
 * the learner sees. The form confirms straight from the code on the bank line.
 */
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { toast } from "@/stores/ui";
import { nhCardPrice, vndOf } from "@/lib/price";
import { adminConfirm, adminConfirmRef, adminPayments, adminReject, type AdminPayment } from "./api";

const STATUS: Record<AdminPayment["status"], string> = { pending: "Chờ xác nhận", confirmed: "Đã xác nhận", rejected: "Từ chối" };
const when = (t: string) => new Date(t).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" });

export function Payments() {
  const [all, setAll] = useState(false);
  const [rows, setRows] = useState<AdminPayment[] | null>(null);
  const [err, setErr] = useState("");
  const [ref, setRef] = useState("");
  const [amount, setAmount] = useState(String(nhCardPrice().amount)); // current card price

  const load = useCallback(async () => {
    setErr("");
    try {
      setRows(await adminPayments(all ? null : "pending"));
    } catch (e) {
      setErr((e as Error).message);
      setRows([]); // was left "Đang tải…" forever after an error
    }
  }, [all]);
  useEffect(() => {
    void load();
  }, [load]);

  const act = async (f: () => Promise<unknown>, ok: string) => {
    try {
      await f();
      toast(ok);
      await load();
    } catch (e) {
      setErr((e as Error).message);
    }
  };
  const confirm = (p: AdminPayment) => {
    if (window.confirm(`Xác nhận ${p.username || p.email} đã chuyển ${vndOf(p.amount)} (mã ${p.ref})? Thẻ học viên được mở ngay.`))
      void act(() => adminConfirm(p.id), `Đã mở Thẻ học viên cho ${p.username || p.email}`);
  };
  const reject = (p: AdminPayment) => {
    const note = window.prompt("Lý do (học viên sẽ thấy):", "Chưa nhận được tiền chuyển khoản");
    if (note !== null) void act(() => adminReject(p.id, note), "Đã từ chối yêu cầu");
  };
  const byRef = (e: FormEvent) => {
    e.preventDefault();
    if (!/^[A-Za-z0-9]{6}$/.test(ref.trim())) return setErr("Mã chuyển khoản gồm 6 ký tự.");
    void act(() => adminConfirmRef(ref, Number(amount) || 0), `Đã mở Thẻ học viên cho mã ${ref.toUpperCase()}`).then(() => setRef(""));
  };

  return (
    <div className="space-y-3 text-[13px]">
      <form onSubmit={byRef} className="flex flex-wrap items-end gap-2 rounded-xl border border-[#E4E5F0] p-2.5">
        <label className="flex flex-col gap-0.5">
          <span className="text-[12px] text-[#5C5E80]">Mã trên sao kê (6 ký tự cuối nội dung)</span>
          <input value={ref} onChange={(e) => setRef(e.target.value)} placeholder="K7M2QX" className="w-28 rounded-lg border-2 border-[#E4E5F0] px-2 py-1 font-mono uppercase" />
        </label>
        <label className="flex flex-col gap-0.5">
          <span className="text-[12px] text-[#5C5E80]">Số tiền</span>
          <input value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))} className="w-24 rounded-lg border-2 border-[#E4E5F0] px-2 py-1" />
        </label>
        <button type="submit" className="rounded-lg bg-[#2E7D4F] px-3 py-1.5 font-bold text-white">Xác nhận theo mã</button>
      </form>
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => setAll(!all)} className="rounded-full border border-[#E4E5F0] px-3 py-1 font-semibold">
          {all ? "Chỉ xem chờ xác nhận" : "Xem tất cả"}
        </button>
        <button type="button" onClick={() => void load()} className="rounded-full border border-[#E4E5F0] px-3 py-1 font-semibold">Tải lại</button>
      </div>
      {err && <p className="text-[#C8102E]">{err}</p>}
      {rows === null ? (
        <p className="text-[#8A8FA8]">Đang tải…</p>
      ) : !rows.length ? (
        <p className="text-[#8A8FA8]">{all ? "Chưa có yêu cầu nào." : "Không có yêu cầu nào đang chờ."}</p>
      ) : (
        <ul className="space-y-1.5">
          {rows.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-[#E4E5F0] px-2.5 py-2">
              <b className="min-w-0 flex-1 truncate">
                {p.username || "?"} <span className="font-normal text-[#8A8FA8]">{p.email}</span>
              </b>
              <span className="font-mono font-bold text-[#A61E22]">{p.ref}</span>
              <span>{vndOf(p.amount)}</span>
              <span className="text-[#8A8FA8]">{when(p.created_at)}</span>
              {p.status === "pending" ? (
                <span className="flex gap-1.5">
                  <button type="button" onClick={() => confirm(p)} className="rounded-lg bg-[#2E7D4F] px-2.5 py-1 font-bold text-white">Xác nhận</button>
                  <button type="button" onClick={() => reject(p)} className="rounded-lg border border-[#E4E5F0] px-2.5 py-1 font-semibold">Từ chối</button>
                </span>
              ) : (
                <span className={p.status === "confirmed" ? "text-[#2E7D4F]" : "text-[#C8102E]"}>
                  {STATUS[p.status]}
                  {p.note ? ` – ${p.note}` : ""}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
