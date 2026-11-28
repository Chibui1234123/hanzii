/**
 * Bottom cluster — class bar (sc=1), pron bar (sc=2), room leave bar (sc>=3),
 * emote buttons (campus), help line.
 */
import { usePlayer } from "@/stores/player";
import { callHook } from "@/services/hooks";
import { leaveClass, leavePron, leaveRoomScene } from "@/game/engine/navigation";
import { sendEmote } from "@/services/emotes";
import { campusActive } from "@/services/entitlement";
import { gtClassLesson } from "@/features/gt/core/state";

const EMOTES: [string, string, string][] = [
  ["wave", "你好", "Chào"],
  ["xiexie", "谢谢", "Cảm ơn"],
  ["jiayou", "加油", "Cố lên"],
];

/** Class 1 is open for everyone; classes 2–3 with the card or website pass (spec §6.2). */
const classOpen = (cl: number) => cl <= 1 || campusActive();

/** "▶ Học tiếp": Thử thách of the current session, or its mission once done (spec §7.3). */
function studyNext(cl: number): void {
  if (!classOpen(cl)) return void callHook("openLesson");
  callHook("duoStart", gtClassLesson(cl || 1) || 1);
}

export function BottomBar() {
  const scene = usePlayer((s) => (s.meSeq, s.me.sc));
  const seat = usePlayer((s) => (s.meSeq, s.me.seat));
  const entered = usePlayer((s) => s.entered);
  const cl = usePlayer((s) => (s.meSeq, s.me.cl)) || 1;
  if (!entered) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-3 z-40 flex items-end justify-center gap-2">
      {scene === 1 && (
        <div className="pointer-events-auto flex items-center gap-1.5 rounded-2xl bg-[#050349]/90 p-1.5 shadow-lg">
          {/* spec §4/§7.3: ▶ Học tiếp · Lộ trình · Tủ tài liệu (class not open yet) · Rời lớp */}
          <button type="button" onClick={() => studyNext(cl)} className="rounded-xl bg-[#EA0000] px-3 py-1.5 text-[13px] font-bold text-white">
            ▶ Học tiếp
          </button>
          <button type="button" onClick={() => callHook("openRoadmap", cl)} className="rounded-xl px-3 py-1.5 text-[13px] font-semibold text-white/90 hover:bg-white/15">
            Lộ trình
          </button>
          {!classOpen(cl) && (
            <button type="button" onClick={() => callHook("openLesson")} className="rounded-xl px-3 py-1.5 text-[13px] font-semibold text-white/90 hover:bg-white/15">
              Tủ tài liệu
            </button>
          )}
          <button
            type="button"
            onClick={leaveClass}
            className="rounded-xl px-3 py-1.5 text-[13px] font-semibold text-white/90 hover:bg-white/15"
            style={{ display: seat >= 0 ? "none" : undefined }}
          >
            Rời lớp
          </button>
        </div>
      )}

      {scene === 2 && (
        <div className="pointer-events-auto flex items-center gap-1.5 rounded-2xl bg-[#050349]/90 p-1.5 shadow-lg">
          <button type="button" onClick={leavePron} className="rounded-xl bg-[#EA0000] px-3 py-1.5 text-[13px] font-bold text-white">
            Rời phòng
          </button>
        </div>
      )}

      {scene >= 3 && (
        <div className="pointer-events-auto flex items-center gap-1.5 rounded-2xl bg-[#050349]/90 p-1.5 shadow-lg">
          <button type="button" onClick={leaveRoomScene} className="rounded-xl bg-[#EA0000] px-3 py-1.5 text-[13px] font-bold text-white">
            Rời phòng
          </button>
        </div>
      )}

      {scene === 0 && (
        <div className="pointer-events-auto flex items-center gap-1 rounded-2xl bg-[#050349]/90 p-1.5 shadow-lg">
          {EMOTES.map(([k, zh, vi]) => (
            <button
              key={k}
              type="button"
              onClick={() => sendEmote(k)}
              className="rounded-xl px-2.5 py-1.5 text-[13px] font-semibold text-white/90 hover:bg-white/15"
            >
              <span className="font-['Noto_Serif_SC',serif]">{zh}</span>
              <span className="hidden sm:inline"> {vi}</span>
            </button>
          ))}
        </div>
      )}

      {scene === 0 && (
        <p className="pointer-events-none fixed bottom-1 left-3 hidden max-w-[300px] text-[11px] font-medium text-white/80 md:pointer-fine:block">
          Đi: phím mũi tên hoặc W A S D, hoặc bấm vào sân. Đi tới cửa là vào hoặc ra phòng ngay.
        </p>
      )}
    </div>
  );
}
