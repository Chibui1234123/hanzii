/** "Nhắn NowHanzi" dialog (spec §17.3): advice card + price/discount card by date. */
import { keys, setTarget } from "@/game/engine/state";
import { useUi, toast } from "@/stores/ui";
import { CAMPUS } from "@/config/campus";
import { isLaunch, nhCardPrice, vndOf } from "@/lib/price";
import { NhIcon } from "../bits";
import { FB_CODE, FB_OFF, FB_URL, fbGo, fbStat, fbText } from "./core";

const card = "flex flex-col gap-2 rounded-2xl border border-[#E4E5F0] p-4";
const mainBtn = "mt-auto rounded-xl px-4 py-2 text-[13.5px] font-bold text-white";

export function fbOpen(src = "menu"): void {
  keys.clear();
  setTarget(null);
  fbStat(src, "s");
  useUi.getState().openRoom({
    mark: "社",
    title: "Nhắn NowHanzi",
    sub: "Fanpage Tiếng Trung NowHanzi – trả lời qua Messenger",
    body: <FbView src={src} />,
    variant: "default",
  });
}

function PriceCard() {
  const p = nhCardPrice();
  return (
    <div className={card}>
      <NhIcon k="gift" cls="navy" />
      <b className="text-[15px] text-[#14213D]">{`Giá mở màn ${vndOf(p.amount)} thẻ vĩnh viễn`}</b>
      <small className="text-[12px] text-[#5B5A7A]">
        {`Đến hết 30/11, còn ${p.daysLeft} ngày. Sau đó thẻ ${vndOf(CAMPUS.launch.regular)}.`}
      </small>
      <button type="button" className={`${mainBtn} bg-[#050349]`} onClick={() => useUi.getState().setBuyOpen(true)}>
        Mua thẻ giá mở màn
      </button>
    </div>
  );
}

function CodeCard({ src }: { src: string }) {
  const copy = () => navigator.clipboard?.writeText(FB_CODE).then(() => toast("Đã chép mã " + FB_CODE), () => undefined);
  return (
    <div className={card}>
      <NhIcon k="gift" cls="navy" />
      <b className="text-[15px] text-[#14213D]">{`Mã giảm ${vndOf(FB_OFF)} thẻ vĩnh viễn`}</b>
      <small className="text-[12px] text-[#5B5A7A]">
        {`Thẻ học viên vĩnh viễn còn ${vndOf(nhCardPrice({ disc: true }).amount)} khi nhắn Fanpage kèm mã.`}
      </small>
      <button
        type="button"
        title="Bấm để sao chép mã"
        className="rounded-lg border border-dashed border-[#E2B14A] bg-[#FFFBEF] px-3 py-1.5 text-center text-[15px] font-bold tracking-[.2em] text-[#050349]"
        onClick={copy}
      >
        {FB_CODE}
      </button>
      <button type="button" className={`${mainBtn} bg-[#050349]`} onClick={() => fbGo("code", src)}>
        Nhắn kèm mã
      </button>
    </div>
  );
}

function FbView({ src }: { src: string }) {
  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className={card}>
          <NhIcon k="chat" cls="red" />
          <b className="text-[15px] text-[#14213D]">Tư vấn lộ trình 1-1 miễn phí</b>
          <small className="text-[12px] text-[#5B5A7A]">Giáo viên xem tiến độ của bạn trong khuôn viên và gợi ý lộ trình phù hợp mục tiêu.</small>
          <p className="rounded-xl bg-[#F6F6FA] p-2.5 text-[12px] italic text-[#5B5A7A]">{fbText("tv", src)}</p>
          <button type="button" className={`${mainBtn} bg-[#EA0000]`} onClick={() => fbGo("tv", src)}>
            Nhắn qua Messenger
          </button>
        </div>
        {isLaunch() ? <PriceCard /> : <CodeCard src={src} />}
      </div>
      <a className="mt-3 inline-block text-[13px] font-semibold text-[#5B5A7A] underline" href={FB_URL} target="_blank" rel="noopener" onClick={() => fbStat(src, "c")}>
        Xem Fanpage Tiếng Trung NowHanzi ↗
      </a>
    </div>
  );
}
