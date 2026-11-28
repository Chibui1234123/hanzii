/** "Giải tuần" tab, first tab of Bảng thành tích (spec §16, §25 E). */
import { useUi, toast } from "@/stores/ui";
import { permActive, isOwner } from "@/services/entitlement";
import { cardPriceText, vndOf } from "@/lib/price";
import { cuidNow } from "@/features/social/community/identity";
import { FB_MSG_URL, fbStat } from "@/features/social/fb/core";
import { PRIZE, prizeState, timeLeft } from "./state";
import { rankPrize } from "./split";
import { usePrizeRows } from "./board";
import { verifyCode } from "./verify";
import { PrizeRows, PRIZE_RULES } from "./PrizeRows";

const WEEK_TXT = "30/11–6/12";

function Header({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="rounded-2xl bg-[#050349] p-4 text-white">
      <b className="block text-[16px]">{title}</b>
      <span className="text-[12.5px] text-white/80">{sub}</span>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {["Nhất", "Nhì", "Ba"].map((h, i) => (
          <span key={h} className="rounded-full bg-[#FFE7A8] px-2.5 py-0.5 text-[12px] font-bold text-[#050349]">
            {h} {vndOf(PRIZE.amounts[i])}
          </span>
        ))}
      </div>
    </div>
  );
}

function claim(rank: number, code: string): void {
  const txt = `Em nằm trong top 3 Giải tuần ${WEEK_TXT} (hạng ${rank}), mã xác minh ${code}. [giai-tuan]`;
  fbStat("giai-tuan", "c");
  navigator.clipboard?.writeText(txt).then(() => toast("Đã chép sẵn tin nhắn, dán vào Messenger rồi gửi nhé!"), () => undefined);
  window.open(FB_MSG_URL, "_blank", "noopener");
}

export function PrizeTab() {
  const st = prizeState();
  const rows = rankPrize(usePrizeRows());
  const me = cuidNow() || "me";
  const mine = rows.find((r) => r.id === me);
  const third = rows.find((r) => r.rank >= 3 && r.money > 0) || rows[2];
  if (st === "hidden") return null;

  const meLine = (() => {
    if (st === "result" && !mine?.money) return "Cảm ơn bạn đã tham gia tuần giải. Các tuần sau không có giải tiền mặt.";
    if (!mine) return "Bạn chưa có điểm tuần này. Học một buổi là có điểm ngay!";
    if (st === "before") return `Bạn đang đứng thứ ${mine.rank} với ${mine.wp} điểm. Tuần giải bắt đầu 30/11.`;
    if (mine.money > 0) return `Bạn đang đứng thứ ${mine.rank} với ${mine.wp} điểm, đang giữ ${vndOf(mine.money)}.`;
    const need = third ? third.wp - mine.wp + 1 : 1;
    return `Bạn đang đứng thứ ${mine.rank} với ${mine.wp} điểm, cần thêm ${need} điểm để vào top 3.`;
  })();

  return (
    <div className="space-y-3">
      {st === "before" && <Header title="Giải top 3 tuần đầu tiên" sub={`Chỉ tuần ${WEEK_TXT}. Tuần này là tuần chạy thử, chưa tính giải.`} />}
      {st === "live" && <Header title={`Tuần ${WEEK_TXT}, tuần duy nhất có giải`} sub={timeLeft()} />}
      {st === "result" && <Header title={`Giải tuần ${WEEK_TXT} đã kết thúc`} sub="Kết quả giải tuần" />}

      {st === "result" && mine && mine.money > 0 && (
        <div className="rounded-2xl border-2 border-[#E2B14A] bg-[#FFFBEF] p-3 text-center">
          <b className="block">Chúc mừng! Bạn đoạt giải hạng {mine.rank}: {vndOf(mine.money)}</b>
          <span className="text-[12.5px] text-[#5B5A7A]">Mã xác minh – nhắn Fanpage trong {PRIZE.claimDays} ngày để nhận giải</span>
          <code className="my-2 block text-[26px] font-bold tracking-[.15em] text-[#050349]">{verifyCode(me, PRIZE.week)}</code>
          <button type="button" className="rounded-xl bg-[#EA0000] px-4 py-2 font-bold text-white" onClick={() => claim(mine.rank, verifyCode(me, PRIZE.week))}>
            Nhắn Fanpage nhận giải
          </button>
        </div>
      )}

      <p className="text-[13px] font-semibold text-[#050349]">{meLine}</p>
      <PrizeRows
        rows={st === "result" ? rows.filter((r) => r.rank <= (isOwner() ? 5 : 3)) : rows.slice(0, 20)}
        me={me}
        showMoney={st !== "before"}
        codes={st === "result" && isOwner() ? (id) => verifyCode(id, PRIZE.week) : undefined}
      />

      <details className="rounded-xl border border-[#E4E5F0] p-3 text-[13px]">
        <summary className="cursor-pointer font-bold">Luật giải</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-[#5B5A7A]">
          {PRIZE_RULES.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      </details>

      {!permActive() && st !== "result" && (
        <button type="button" className="w-full rounded-xl bg-[#EA0000] py-2.5 font-bold text-white" onClick={() => useUi.getState().setBuyOpen(true)}>
          Mở mọi bài để kiếm điểm, {cardPriceText()}
        </button>
      )}
    </div>
  );
}
