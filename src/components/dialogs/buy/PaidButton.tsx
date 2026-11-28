/**
 * "Tôi đã chuyển khoản" (plan 22.5): sends a confirmation request to NowHanzi
 * and shows its status. An admin confirms on Quản trị → Thanh toán (the payment
 * code in the bank note tells who paid; the learner never needs to see it).
 * While the dialog is open it checks every 15 s and unlocks once confirmed.
 */
import { useEffect, useState } from "react";
import { checkPaid, requestPayment, type Payment } from "@/services/entitlement";
import { emitHook } from "@/services/hooks";

export function PaidButton({ amount }: { amount: number; payCode?: string }) {
  const [p, setP] = useState<Payment | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  // show an earlier request when the dialog opens
  useEffect(() => {
    void checkPaid().then(setP);
  }, []);

  // until confirmed: ask the server every 15 s
  useEffect(() => {
    if (p?.status === "confirmed") return;
    const t = setInterval(async () => {
      const n = await checkPaid();
      if (n && n.status !== p?.status) {
        setP(n);
        if (n.status === "confirmed") emitHook("entActivated");
      }
    }, 15000);
    return () => clearInterval(t);
  }, [p?.status]);

  const send = async () => {
    if (busy) return;
    setBusy(true);
    setErr("");
    try {
      setP(await requestPayment(amount));
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (p?.status === "confirmed") return <p className="mt-1.5 text-[13px] font-semibold text-[#2E7D4F]">✓ Đã kích hoạt thẻ học viên khuôn viên</p>;
  return (
    <div className="mt-1.5">
      {p?.status === "pending" ? (
        <p className="text-[13px] font-medium text-[#5C5E80]">
          ⏳ Đang chờ NowHanzi xác nhận… Thẻ tự mở ngay khi được xác nhận, bạn có thể đóng hộp này.
        </p>
      ) : (
        <>
          {p?.status === "rejected" && (
            <p className="mb-1 text-[13px] text-[#C8102E]">Yêu cầu trước chưa được xác nhận{p.note ? `: ${p.note}` : "."}</p>
          )}
          <button type="button" onClick={send} disabled={busy} className="rounded-xl bg-[#EA0000] px-4 py-2 text-[14px] font-bold text-white disabled:opacity-60">
            Tôi đã chuyển khoản
          </button>
        </>
      )}
      {err && <p className="mt-1 text-[13px] text-[#C8102E]">{err}</p>}
    </div>
  );
}
