/** Bảng hạng tuần (spec §10.2): leagues by weekly points. */
import { usePlayer } from "@/stores/player";
import {
  COMM, league, wkPoints, commDocs, hasComm, cuidNow, useSocial,
  } from "../community";
import { permActive } from "@/services/entitlement";

/* ================= hạng tuần ================= */
export function WeekBoard() {
  useSocial((s) => s.seq);
  const points = usePlayer((s) => s.points);
  const myL = league(points);
  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {COMM.leagues.map((L) => (
          <span
            key={L[1]}
            className={`rounded-full border px-2.5 py-1 text-[12px] font-semibold ${
              L === myL ? "border-[#E2B14A] bg-[#FFFBEF] text-[#050349]" : "border-[#E4E5F0] text-[#8A8FA8]"
            }`}
          >{`${L[2]} ${L[1]} – từ ${L[0]} điểm`}</span>
        ))}
      </div>
      {!hasComm() ? (
        <p className="py-4 text-[13px] text-[#5B5A7A]">{`Bảng hạng tuần cần kết nối mạng. Bạn đang ở hạng ${myL[1]} với ${wkPoints()} điểm tuần này.`}</p>
      ) : (
        <WeekRows myL={myL} />
      )}
    </div>
  );
}

function WeekRows({ myL }: { myL: [number, string, string] }) {
  const rows = commDocs()
    .filter((d) => league(Number(d.total_points) || 0) === myL)
    .sort((a, b) => (b.week_points || 0) - (a.week_points || 0))
    .slice(0, 20);
  return (
    <div>
      <p className="mb-2 text-[12.5px] text-[#5B5A7A]">{`Hạng ${myL[1]}: bạn thi đấu với những người cùng trình độ. Mỗi thứ Hai bảng làm mới từ đầu.`}</p>
      <ul className="space-y-1">
        {rows.map((r, i) => (
          <li key={r.id || i} className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-[13px] ${r.id === cuidNow() ? "bg-[#FFFBEF] font-bold" : ""}`}>
            <span className="w-6 text-center">{i < 3 ? ["🥇", "🥈", "🥉"][i] : i + 1}</span>
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: r.color || "#EA0000" }} />
            <b className="flex-1 truncate">{(r.vip || (r.id === cuidNow() && permActive()) ? "★ " : "") + String(r.nickname || "Học viên").slice(0, 20) + (r.id === cuidNow() ? " (bạn)" : "")}</b>
            <span className="text-[#5B5A7A]">{`${r.week_points || 0} điểm tuần`}</span>
          </li>
        ))}
        {!rows.length ? <li className="py-3 text-center text-[13px] text-[#8A8FA8]">Chưa có ai trong hạng này tuần này. Học ngay để đứng đầu!</li> : null}
      </ul>
    </div>
  );
}
