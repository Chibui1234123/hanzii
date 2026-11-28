/** Ranked rows of the prize tab; money shown only when `showMoney`. */
import { vndOf } from "@/lib/price";
import type { Ranked } from "./split";

export function PrizeRows({ rows, me, showMoney, codes }: { rows: Ranked[]; me: string; showMoney: boolean; codes?: (id: string) => string }) {
  if (!rows.length) return <p className="py-4 text-center text-[13px] text-[#8A8FA8]">Chưa có ai có điểm tuần này.</p>;
  return (
    <ol className="divide-y divide-dashed divide-[#E4E5F0]">
      {rows.map((r) => (
        <li key={r.id} className={`flex items-center gap-3 py-2 text-[13.5px] ${r.id === me ? "rounded-lg bg-[#EA0000]/5 font-bold" : ""}`}>
          <span className="w-7 text-center font-bold text-[#5B5A7A]">{r.rank}</span>
          <span className="min-w-0 flex-1 truncate">
            {r.name}
            {r.vip && <span className="ml-1 text-[#E2A400]" title="Thẻ học viên">★</span>}
            {codes && <code className="ml-2 rounded bg-[#FFF1C9] px-1.5 text-[11px] text-[#7A4E00]">{codes(r.id)}</code>}
          </span>
          <span className="whitespace-nowrap text-[#5B5A7A]">{r.wp} điểm</span>
          {showMoney && r.money > 0 && <b className="whitespace-nowrap text-[#A61E22]">{vndOf(r.money)}</b>}
        </li>
      ))}
    </ol>
  );
}

export const PRIZE_RULES = [
  "Ai cũng được tranh giải, kể cả người không mua thẻ.",
  "Chỉ tính điểm học trên trang web chính thức nowhanzi.pages.dev.",
  "Xếp theo điểm tuần của tuần 30/11–6/12. Xu từ Vòng quay không tính.",
  "Mỗi việc chỉ được điểm một lần mỗi ngày. Giờ học chung 20:00–21:00: điểm x2.",
  "Bằng điểm: cộng tiền các hạng nhóm bằng điểm chiếm rồi chia đều, làm tròn nghìn đồng.",
  "Người trong top 3 nhắn Fanpage NowHanzi trong 7 ngày, kèm mã xác minh.",
  "Trung tâm kiểm tra lại tiến độ học trước khi trao giải. Điểm bất thường hoặc gian lận bị loại.",
];
