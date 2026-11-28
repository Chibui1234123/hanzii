/** Hồ sơ → Giải đấu: weekly league per class (spec §14.6). */
import { useState } from "react";
import { me } from "@/game/engine/state";
import { ls } from "@/lib/storage";
import { wkId } from "@/lib/helpers";
import { ChipRow } from "@/features/ui-bits";
import { gtClassName } from "@/game/world/geometry";
import { commDb, commDocs, commUid, wkPoints } from "../state";
import { cardCls, rowCls, viCls } from "./styles";
import { permActive } from "@/services/entitlement";

/* ---------------- Giải đấu tuần theo lớp ---------------- */
export function LeagueTab() {
  const lv = Number(ls.get("nh:lv")) || 1;
  const wk = wkId();
  const [cur, setCur] = useState(lv);
  const now = new Date();
  const end = new Date(now);
  end.setDate(now.getDate() + ((7 - (now.getDay() || 7)) % 7));
  end.setHours(23, 59, 59, 0);
  const ms = +end - +now;
  const dd = Math.floor(ms / 864e5);
  const hh = Math.floor((ms % 864e5) / 36e5);

  const cdb = commDb();
  const cuid = commUid();
  const rows = commDocs()
    .filter((d) => d.week === wk && (Number(d.hsk_level) || 1) === cur)
    .map((d) => ({ id: d.id, nickname: d.nickname || "Học viên", week_points: Number(d.week_points) || 0, vip: !!d.vip }));
  if (cur === lv && !rows.some((r) => r.id === cuid)) rows.push({ id: cuid || "me", nickname: me.n || "Bạn", week_points: wkPoints(), vip: permActive() });
  rows.sort((a, b) => b.week_points - a.week_points);
  const top = rows.slice(0, 20);

  return (
    <div className={cardCls}>
      <div className={rowCls}>🏆 Giải đấu tuần theo lớp</div>
      <p className={viCls}>
        Xếp hạng theo điểm kiếm được trong tuần này – kết thúc sau {dd} ngày {hh} giờ (Chủ nhật 23:59). Top 3 mỗi lớp lên Nhà vinh danh.
      </p>
      <ChipRow items={[1, 2, 3].map((l): [string, string] => [String(l), gtClassName(l)])} active={String(cur)} onPick={(k) => setCur(+k)} />
      <ol className="mt-2 grid gap-1.5">
        {!cdb && <li className="rounded-[10px] border border-[#E4E5F0] px-3 py-2 text-[13px] text-[#5B5A7A]">Giải đấu cần đăng nhập để thấy bạn cùng lớp. Điểm tuần của bạn vẫn được tính.</li>}
        {top.map((r, i) => (
          <li
            key={r.id}
            className={`grid grid-cols-[2.2rem_1fr_auto] items-center gap-2 rounded-[10px] border px-3 py-1.5 ${
              r.id === cuid || r.id === "me" ? "border-[#EA0000] bg-[#EA0000]/5 font-bold" : "border-[#E4E5F0]"
            }`}
          >
            <span className="text-center font-extrabold">{i < 3 ? ["🥇", "🥈", "🥉"][i] : i + 1}</span>
            <span>
              {r.vip && <span className="mr-1 text-[#E2A400]" title="Thẻ học viên">★</span>}
              {r.nickname}
            </span>
            <b>{r.week_points} điểm</b>
          </li>
        ))}
        {!top.length && cdb && <li className="rounded-[10px] border border-[#E4E5F0] px-3 py-2 text-[13px] text-[#5B5A7A]">Chưa có ai trong lớp này tuần này.</li>}
      </ol>
    </div>
  );
}
