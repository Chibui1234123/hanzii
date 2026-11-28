/** Step 3 – activation code (spec §17.1 item 7, §17.2). */
import { useState } from "react";
import { activate } from "@/services/entitlement";
import { dmy } from "@/lib/helpers";
import { emitHook } from "@/services/hooks";
import { PaidButton } from "./PaidButton";

export function StepCode({ amount, payCode, owned }: { amount: number; payCode: string; owned: boolean }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);

  const submit = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const r = await activate(code);
      setCode("");
      setMsg({ ok: true, t: r.kind === "campus" ? "Đã kích hoạt thẻ học viên khuôn viên" : "Đã mở gói tự học đến " + dmy(r.until!) });
      emitHook("entActivated");
    } catch (e) {
      setMsg({ ok: false, t: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <li>
      <b>Bước 3 – Nhập mã kích hoạt</b>
      <p className="text-[13px] text-[#5C5E80]">
        Chuyển khoản xong, đợi NowHanzi confirm cho bạn.
      </p>
      {!owned && <PaidButton amount={amount} payCode={payCode} />}
      <p className="mt-2 text-[12px] text-[#8A8FA8]">Hoặc nhập mã kích hoạt nếu NowHanzi gửi mã cho bạn:</p>
      <div className="mt-1.5 flex gap-2">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          placeholder="NHK-XXXXXX-XXXX"
          aria-label="Mã kích hoạt"
          className="min-w-0 flex-1 rounded-xl border-2 border-[#E4E5F0] px-3 py-2 font-mono text-[14px] uppercase outline-none focus:border-[#EA0000]"
        />
        <button type="button" onClick={submit} disabled={busy} className="rounded-xl bg-[#050349] px-4 py-2 text-[14px] font-bold text-white disabled:opacity-60">
          Kích hoạt
        </button>
      </div>
      {msg && <p className={`mt-1.5 text-[13px] font-medium ${msg.ok ? "text-[#2E7D4F]" : "text-[#C8102E]"}`}>{msg.t}</p>}
    </li>
  );
}
