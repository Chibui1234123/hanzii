/** Step 2 – VietQR bank transfer (spec §17.1 item 6). */
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { CAMPUS } from "@/config/campus";
import { vietQR } from "@/services/entitlement";
import { vndOf } from "@/lib/price";
import { copyText } from "./copy";

export function StepQR({ amount, note }: { amount: number; note: string }) {
  const B = CAMPUS.bank;
  const [qr, setQr] = useState("");

  useEffect(() => {
    if (!B?.account || !B.bin) return;
    QRCode.toDataURL(vietQR({ bin: B.bin, account: B.account, amount, note }), { margin: 1, width: 220 })
      .then(setQr)
      .catch(() => setQr(""));
  }, [amount, note, B]);

  const rows: [string, string, boolean][] = [
    ["Ngân hàng", B?.name || "", false],
    ["Số tài khoản", B?.account || "", true],
    ["Chủ tài khoản", B?.holder || "", false],
    ["Số tiền", vndOf(amount), false],
    ["Nội dung", note, true],
  ];

  return (
    <li>
      <b>Bước 2 – Quét mã để chuyển khoản</b>
      <p className="text-[13px] text-[#5C5E80]">Mở app ngân hàng, quét mã. Số tiền và nội dung đã điền sẵn.</p>
      <div className="mt-2 flex flex-wrap gap-4">
        {qr ? (
          <img src={qr} alt={"Mã VietQR chuyển khoản " + vndOf(amount)} className="h-[150px] w-[150px] rounded-lg border border-[#E4E5F0]" />
        ) : (
          <div className="grid h-[150px] w-[150px] place-items-center rounded-lg border border-[#E4E5F0] p-2 text-center text-[12px] text-[#5C5E80]">
            Không tạo được QR, chuyển tay theo thông tin bên cạnh
          </div>
        )}
        <dl className="min-w-0 flex-1 space-y-1.5 text-[13px]">
          {rows.map(([k, v, cp]) => (
            <div key={k} className="flex items-baseline gap-1.5">
              <dt className="w-[110px] shrink-0 text-[#8A8FA8]">{k}</dt>
              <dd className="flex min-w-0 items-center gap-1 font-medium">
                <span className="break-all">{v}</span>
                {cp && (
                  <button type="button" onClick={() => copyText(v, k.toLowerCase())} className="rounded bg-[#EFF1F8] px-1.5 py-0.5 text-[11px] font-semibold text-[#050349]">
                    Chép
                  </button>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </li>
  );
}
