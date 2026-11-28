/** Price + benefits block of the buy dialog (spec §17.1 items 2–4). */
import { nhCardPrice, perLessonText, vndOf, type CardPrice } from "@/lib/price";
import { CAMPUS } from "@/config/campus";

export const BENEFITS = [
  "Mở ngay mọi lớp, mọi bài, không cần chờ tích sao",
  "Vào Thư viện, Khu vui chơi, Văn phòng tuyển sinh từ hôm nay",
  "Khung tên vàng trên bản đồ và bảng xếp hạng, ai cũng thấy",
  "Đồ trang phục riêng chỉ người có thẻ mới mua được",
  "Mỗi tuần 1 lần đóng băng chuỗi miễn phí",
  "2 lượt Vòng quay may mắn miễn phí mỗi ngày (thường 1)",
  "Tải sách giáo khoa chuẩn bản PDF trong thư viện",
];

export function PriceBlock({ price }: { price: CardPrice }) {
  return (
    <div className="space-y-3">
      <div className="text-[15px]">
        <b className="text-[18px] text-[#A61E22]">
          {price.was && <s className="mr-1.5 text-[15px] font-normal text-[#8A8FA8]">{vndOf(price.was)}</s>}
          {vndOf(price.amount)}, trả một lần
        </b>
        {price.early && (
          <p className="text-[13px] text-[#5C5E80]">
            Giá mở màn đến hết 30/11, còn {price.daysLeft} ngày. Sau đó {vndOf(CAMPUS.launch.regular)}.
          </p>
        )}
        <p className="text-[13px] text-[#5C5E80]">
          {CAMPUS.launch.lessons} bài Giao tiếp, chỉ khoảng {perLessonText()} mỗi bài.
        </p>
      </div>
      <ul className="space-y-1 rounded-2xl bg-[#050349] p-3 text-[13px] text-white">
        {BENEFITS.map((b) => (
          <li key={b} className="flex gap-2">
            <span className="text-[#FFE7A8]">✓</span>
            <span>{b}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Current price for the buy flow, respecting the learner's CAMPUS20 choice. */
export const currentPrice = (disc: boolean) => nhCardPrice({ disc });
