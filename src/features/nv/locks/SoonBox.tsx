/** "Ra mắt 30/11" lock box for Thư viện / Văn phòng tuyển sinh (spec §6.3). */
import type { ReactNode } from "react";
import { callHook } from "@/services/hooks";
import { useUi } from "@/stores/ui";
import { nhPriceLine } from "@/lib/price";
import { openNvRoom } from "../room";
import { SOON_Z } from "./rules";

export const btnRed = "rounded-xl bg-[#EA0000] px-4 py-2 text-[14px] font-bold text-white";
export const btnGhost =
  "rounded-xl border-2 border-[#E4E5F0] bg-transparent px-4 py-2 text-[14px] font-bold text-[#3D3E5C] hover:border-[#050349]";

export function openSoonBox(z: string): void {
  const name = SOON_Z[z];
  const fb = callHook<ReactNode>("fbLine", "khu-khoa-" + z);
  openNvRoom(
    "🔒",
    `${name} – Ra mắt 30/11`,
    "Sắp mở cho mọi người",
    <div className="grid justify-items-center gap-2.5 px-1.5 py-2.5 text-center">
      <div className="text-[44px] leading-none">🔒</div>
      <b className="text-[15px] text-[#050349]">{name} mở cho mọi người từ ngày 30/11</b>
      <p className="m-0 text-[13px] text-[#5B5A7A]">Có Thẻ học viên vĩnh viễn là vào được ngay từ hôm nay.</p>
      <p className="m-0 text-[13px] font-semibold text-[#A61E22]">{nhPriceLine()}</p>
      <div className="flex flex-wrap justify-center gap-2.5">
        <button type="button" onClick={() => callHook("openBuy")} className={btnRed}>
          Mua thẻ / nhập mã
        </button>
        <button type="button" onClick={() => useUi.getState().closeRoom()} className={btnGhost}>
          Để sau
        </button>
      </div>
      {fb}
    </div>,
  );
}
