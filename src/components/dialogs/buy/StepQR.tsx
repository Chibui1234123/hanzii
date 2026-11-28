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
  // the transfer note (with the payment code that tells NowHanzi who paid) is
  // filled in by the QR; it is only shown for manual transfers (28/11)
  const [manual, setManual] = useState(false);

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
    ...(manual || !qr ? ([["Nội dung", note, true]] as [string, string, boolean][]) : []),
  ];

  return (
    <li>
      <b>Bước 2 – Quét mã để chuyển khoản</b>
      <p className="text-[13px] text-[#5C5E80]">Mở app ngân hàng, quét mã. Số tiền và nội dung đã điền sẵn, không cần sửa gì.</p>
      {/* responsive: the details keep a readable width and drop under the QR when space is short (28/11) */}
      <div className="mt-2 flex flex-wrap items-start justify-center gap-4">
        {qr ? (
          <img src={qr} alt={"Mã VietQR chuyển khoản " + vndOf(amount)} className="aspect-square w-[min(160px,60vw)] rounded-lg border border-[#E4E5F0]" />
        ) : (
          <div className="grid aspect-square w-[min(160px,60vw)] place-items-center rounded-lg border border-[#E4E5F0] p-2 text-center text-[12px] text-[#5C5E80]">
            Không tạo được QR, chuyển tay theo thông tin bên dưới
          </div>
        )}
        <dl className="min-w-[min(100%,15rem)] flex-1 divide-y divide-[#EFF1F8] text-[13px]">
          {rows.map(([k, v, cp]) => (
            <div key={k} className="flex flex-wrap items-center gap-x-2 gap-y-0.5 py-1.5">
              <dt className="w-[6.5rem] shrink-0 text-[#8A8FA8]">{k}</dt>
              <dd className="flex min-w-[min(100%,9rem)] flex-1 items-center justify-between gap-2 font-medium">
                <span className={`[overflow-wrap:anywhere] ${k === "Nội dung" ? "rounded-md bg-[#FFF8EC] px-1.5 py-0.5 font-mono text-[12.5px] font-bold text-[#A61E22]" : ""}`}>{v}</span>
                {cp && (
                  <button
                    type="button"
                    onClick={() => copyText(v, k.toLowerCase())}
                    className="min-h-8 shrink-0 rounded-lg bg-[#EFF1F8] px-2.5 text-[12px] font-semibold text-[#050349] pointer-coarse:min-h-9"
                  >
                    Chép
                  </button>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </div>
      {qr && !manual && (
        <button type="button" onClick={() => setManual(true)} className="mt-1 text-[12px] font-semibold text-[#5C5E80] underline underline-offset-2">
          Không quét được mã? Chuyển khoản thủ công
        </button>
      )}
      {manual && qr && <p className="mt-1 text-[12px] text-[#5C5E80]">Chuyển thủ công: ghi đúng nội dung trên để NowHanzi biết ai đã chuyển.</p>}
    </li>
  );
}
