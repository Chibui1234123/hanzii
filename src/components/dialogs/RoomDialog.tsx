/**
 * Shared feature dialog — replaces <dialog id="room">.
 * Feature components render into `room.body`; variant applies the
 * original class hooks (wb = lesson whiteboard, duo = challenge mode).
 */
import { SHEET_BODY, SHEET_CLOSE, SHEET_HEAD, SHEET_OVERLAY, SHEET_PANEL, SHEET_SUB, SHEET_TITLE } from "./sheet";
import { useEffect } from "react";
import { useUi } from "@/stores/ui";

export function RoomDialog() {
  const room = useUi((s) => s.room);
  const closeRoom = useUi((s) => s.closeRoom);

  useEffect(() => {
    if (!room.open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRoom();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [room.open, closeRoom]);

  if (!room.open) return null;

  return (
    <div
      className={SHEET_OVERLAY}
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) closeRoom();
      }}
    >
      <div
        role="dialog"
        aria-labelledby="roomTitle"
        className={`${SHEET_PANEL} ${
          room.variant === "admin" ? "max-w-6xl" : room.variant === "wb" ? "max-w-4xl" : room.variant === "duo" ? "max-w-2xl" : "max-w-xl"
        }`}
      >
        <div className={SHEET_HEAD}>
          <div className="font-['Noto_Serif_SC',serif] text-2xl font-semibold text-[#E2B14A]">{room.mark}</div>
          <div className="min-w-0 flex-1">
            <h2 id="roomTitle" className={SHEET_TITLE}>
              {room.title}
            </h2>
            <p className={SHEET_SUB}>{room.sub}</p>
          </div>
          <button
            type="button"
            onClick={closeRoom}
            aria-label={room.variant === "wb" ? "Về lớp" : "Đóng"}
            className={`${SHEET_CLOSE} ${room.variant === "wb" ? "px-3 text-[13px] font-semibold" : "text-xl"}`}
          >
            {room.variant === "wb" ? "← Về lớp" : "×"}
          </button>
        </div>
        <div key={room.key} data-room-body className={SHEET_BODY}>
          {room.body}
        </div>
      </div>
    </div>
  );
}
