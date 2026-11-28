/** Entry-screen avatar preview: turns through 4 directions with the name under it (spec §2). */
import { useEffect, useState } from "react";
import { avatarSvgUri, lvOf } from "@/game/entities/avatar-svg";

/** front → right side → back → left side (mirrored) */
const TURN: { view: 0 | 1 | 2; flip: boolean }[] = [
  { view: 0, flip: false },
  { view: 1, flip: false },
  { view: 2, flip: false },
  { view: 1, flip: true },
];

export function AvatarPreview({ hair, name }: { hair: number; name: string }) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((x) => x + 1), 700);
    return () => clearInterval(t);
  }, []);
  const { view, flip } = TURN[tick % 4];
  return (
    <div className="relative mx-auto mb-2 h-[148px] w-[140px]">
      <div className="absolute inset-x-2 bottom-5 h-6 rounded-[50%] bg-[#9CC46F]/60" />
      <img
        src={avatarSvgUri(hair, lvOf(0), view)}
        alt=""
        className="absolute inset-x-0 top-0 m-auto h-[124px]"
        style={flip ? { transform: "scaleX(-1)" } : undefined}
        draggable={false}
      />
      <span className="absolute inset-x-0 bottom-0 mx-auto w-max max-w-full truncate rounded-full bg-[#EA0000] px-2.5 py-0.5 text-[11px] font-bold text-white">
        {(name || "Bạn") + " Lv1"}
      </span>
    </div>
  );
}
