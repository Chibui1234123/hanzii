/**
 * Step 1 – Nhắn Fanpage (spec §17.1 item 5).
 * Before 1/12: plain "buy" message, no discount.
 * From 1/12: "Nhắn Fanpage, giảm 20.000đ" → message with CAMPUS20,
 * amount becomes 79.000đ, with a "Bỏ giảm giá" button.
 */
import { discAllowed, FB_CODE, vndOf } from "@/lib/price";
import { CAMPUS } from "@/config/campus";
import { fbGo } from "@/features/social/fb";

const btn = "rounded-xl px-3 py-1.5 text-[13px] font-bold";

export function StepFanpage({ disc, setDisc }: { disc: boolean; setDisc: (v: boolean) => void }) {
  const canDisc = discAllowed();
  const off = vndOf(CAMPUS.launch.fbOff);
  return (
    <li className={disc ? "rounded-xl bg-[#F0F7F1] p-2.5" : ""}>
      <b>{canDisc ? `Bước 1 – Nhắn Fanpage, giảm ${off}` : "Bước 1 – Nhắn Fanpage NowHanzi"}</b>
      <p className="text-[13px] text-[#5C5E80]">
        Gửi tin nhắn soạn sẵn để trung tâm biết bạn mua thẻ. Mã kích hoạt được gửi lại qua Messenger.
      </p>
      <div className="mt-1.5 flex flex-wrap gap-2">
        <button
          type="button"
          className={`${btn} bg-[#EA0000] text-white`}
          onClick={() => {
            if (canDisc) setDisc(true);
            void fbGo(canDisc ? "code" : "buy", "mua-the");
          }}
        >
          {canDisc ? `Nhắn Fanpage, giảm ${off}` : "Nhắn Fanpage"}
        </button>
        {disc && (
          <button type="button" className={`${btn} border border-[#E4E5F0] font-semibold`} onClick={() => setDisc(false)}>
            Bỏ giảm giá
          </button>
        )}
      </div>
      {disc && (
        <p className="mt-1 text-[12px] font-medium text-[#2E7D4F]">
          Đã áp dụng mã {FB_CODE}. Nhớ gửi tin nhắn trên Messenger để trung tâm đối chiếu nhé.
        </p>
      )}
    </li>
  );
}
