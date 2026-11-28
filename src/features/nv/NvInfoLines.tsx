/**
 * Info lines under "Mục tiêu hôm nay" (spec §15.2): prize line, arcade
 * 10.000 progress (while locked), study hour, my group, school weekly challenge.
 */
import type { ReactNode } from "react";
import { callHook } from "@/services/hooks";
import { usePlayer } from "@/stores/player";
import { campusActive } from "@/services/entitlement";
import { prizeState } from "@/features/prize/state";
import { useArc, ARC_GOAL, openArcBox } from "./locks";

const COMM = { hour: [20, 21], goal: 1000 };
// shown on phones too (28/11 request; v79 hid them ≤ 820 px)
const qcomm = "mt-1.5 flex flex-col gap-0.5 rounded-xl bg-[#EA0000]/[0.06] px-2.5 py-2 text-[13px]";
const fmt = (n: number) => n.toLocaleString("vi-VN");

interface GpInfo {
  code: string;
  name: string;
}
interface GpStats {
  week_points: number;
  goal: number;
  active_today: number;
  members: unknown[];
}

function Line({ onClick, accent, children }: { onClick?: () => void; accent?: string; children: ReactNode }) {
  if (!onClick) return <div className={qcomm}>{children}</div>;
  return (
    <button type="button" onClick={onClick} className={`${qcomm} w-full cursor-pointer text-left ${accent || ""}`}>
      {children}
    </button>
  );
}

function Bar({ pct }: { pct: number }) {
  return (
    <div className="mt-1 h-1.5 overflow-hidden rounded-[3px] bg-black/[0.08]">
      <i className="block h-full rounded-[3px] bg-[#EA0000]" style={{ width: `${Math.min(100, pct)}%` }} />
    </div>
  );
}

export function NvInfoLines() {
  const arc = useArc();
  const mine = usePlayer((s) => s.points);
  const sh = !!callHook<boolean>("studyHour");
  const mates = callHook<number>("classMates") ?? 0;
  const gp = callHook<GpInfo | null>("gpInfo");
  const gs = gp?.code ? callHook<GpStats | undefined>("gpStats") : undefined;
  const tot = callHook<number>("commTotal") ?? 0;
  const wkPts = callHook<number>("wkPoints") ?? 0;
  const cOk = !!callHook<boolean>("commOk");
  const prize = prizeState();

  return (
    <>
      {prize !== "hidden" && (
        <Line onClick={() => callHook("openBoard", "giai")} accent="border-l-[3px] border-[#E2B14A]">
          <b className="font-bold">🏆 Giải top 3: 300k – 200k – 100k</b>
          <span className="text-[#5B5A7A]">{prize === "result" ? "Xem kết quả giải tuần 30/11–6/12" : "Tuần 30/11–6/12 – xem luật giải"}</span>
        </Line>
      )}
      {!arc.open && !campusActive() && (
        <Line onClick={openArcBox}>
          <b className="font-bold">🎡 Cả trường mở Khu vui chơi</b>
          <span className="text-[#5B5A7A]">
            {fmt(arc.total)}/{fmt(ARC_GOAL)} điểm – bạn góp {fmt(mine)}
          </span>
          <Bar pct={(arc.total / ARC_GOAL) * 100} />
        </Line>
      )}
      <Line>
        <b className="font-bold">{sh ? "⏰ Giờ học chung đang diễn ra" : `⏰ Giờ học chung ${COMM.hour[0]}:00–${COMM.hour[1]}:00`}</b>
        <span className="text-[#5B5A7A]">
          {sh ? `Học trong lớp cùng bạn khác: điểm x2${mates ? ` – ${mates} bạn đang học cùng` : ""}` : "Học cùng bạn khác trong giờ này được điểm x2"}
        </span>
      </Line>
      {gp?.code && gs ? (
        <Line onClick={() => callHook("openBoard", "nhom")} accent="border-l-[3px] border-[#2E7D4F]">
          <b className="font-bold">👥 {gp.name || "Nhóm học"}</b>
          <span className="text-[#5B5A7A]">
            Tuần {Math.min(gs.week_points, gs.goal)}/{gs.goal} điểm – hôm nay {gs.active_today}/{gs.members.length || 1} bạn đã học
          </span>
        </Line>
      ) : null}
      <Line>
        <b className="font-bold">🏮 Thử thách cả trường tuần này</b>
        <span className="text-[#5B5A7A]">{cOk ? `${Math.min(tot, COMM.goal)}/${COMM.goal} điểm – bạn góp ${wkPts}` : "Kết nối mạng để xem tiến độ chung"}</span>
        <Bar pct={(tot / COMM.goal) * 100} />
      </Line>
    </>
  );
}
