/** Owner-only code generator (spec §17.1 item 9, §21). Web pass = 30 days. */
import { useState } from "react";
import { makeCode } from "@/services/entitlement";
import { copyText } from "./copy";

export function OwnerCodes() {
  const [out, setOut] = useState("");
  const [err, setErr] = useState("");

  const gen = async (kind: "campus" | "web") => {
    setErr("");
    try {
      setOut(await makeCode(kind));
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  return (
    <div className="rounded-xl border border-dashed border-[#E2B14A] bg-[#FFFBEF] p-3">
      <b className="text-[13px] text-[#050349]">Tạo mã cho học viên</b>
      <p className="text-[12px] text-[#5C5E80]">
        Chỉ bạn thấy phần này. Mã gói tự học hết hạn sau 30 ngày tính từ hôm nay.
      </p>
      <div className="mt-1.5 flex flex-wrap gap-2 text-[13px]">
        <button type="button" className="rounded-lg bg-[#EA0000] px-2.5 py-1 font-bold text-white" onClick={() => gen("campus")}>
          Mã thẻ khuôn viên
        </button>
        <button type="button" className="rounded-lg bg-[#050349] px-2.5 py-1 font-bold text-white" onClick={() => gen("web")}>
          Mã gói tự học 30 ngày
        </button>
      </div>
      {out && (
        <p className="mt-2 font-mono text-[14px] font-bold text-[#A61E22]">
          {out}{" "}
          <button type="button" className="ml-1 rounded bg-[#EFF1F8] px-1.5 py-0.5 font-sans text-[11px] font-semibold text-[#050349]" onClick={() => copyText(out, "mã")}>
            Chép
          </button>
        </p>
      )}
      {err && <p className="mt-1 text-[12px] text-[#C8102E]">{err}</p>}
    </div>
  );
}
