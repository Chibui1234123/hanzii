/** Mission scene header (place, NPC, cafe menu). */
import { avatarSvgUri } from "@/game/entities/avatar-svg";
import { MsLine } from "../MsLine";
import type { MsMission } from "../data";
import { SCENE_BG } from "./styles";

/* ---------- scene header (ms-scene) ---------- */

export function SceneHeader({ M, onTap }: { M: MsMission; onTap: () => void }) {
  return (
    <div className="relative h-[150px] flex-none overflow-hidden rounded-[18px]" style={{ background: SCENE_BG[M.scene.bg] || SCENE_BG.cafe }}>
      {(M.scene.bg === "cafe" || M.scene.bg === "food") && (
        <div
          className="absolute inset-x-0 top-0 h-[18px] rounded-b-xl"
          style={{ background: "repeating-linear-gradient(90deg,#EA0000 0 26px,#FFF8EC 26px 52px)" }}
        />
      )}
      <span className={`absolute bottom-2 left-3 text-[12px] font-bold text-[#FFF8EC] opacity-90`}>{M.scene.place}</span>
      {M.menu ? (
        <div className="absolute left-3.5 top-7 flex items-center gap-1.5 rounded-[10px] bg-[#1C1A6B] px-2.5 py-1.5 text-[#FFF8EC] shadow-[0_3px_0_#050349]">
          <b className="text-[11px] tracking-wider opacity-80 [writing-mode:vertical-rl]">菜单 – Menu</b>
          {M.menu.map(([z, p, ic]) => (
            <MenuItem key={z} z={z} p={p} i={ic} onTap={onTap} />
          ))}
        </div>
      ) : (
        <div className="absolute left-[18px] top-[18px] text-[54px] leading-none drop-shadow-[0_3px_0_rgba(0,0,0,.12)]">{M.scene.icon}</div>
      )}
      <img className="absolute bottom-[30px] right-[22%] h-[118px]" alt={M.npc.name} src={avatarSvgUri(M.npc.h, M.npc.lv, 0)} />
      <div className={`absolute right-3 top-[30px] text-right ${M.scene.bg === "phone" ? "text-[#FFF8EC]" : "text-[#5A3A22]"}`}>
        <b className="block text-[14px]">
          {M.npc.name} <span lang="zh-CN">{M.npc.zh}</span>
        </b>
        <small className="text-[11px]">{M.menu ? "nhân viên quầy" : "đang chờ bạn"}</small>
      </div>
    </div>
  );
}

/* ---------- menu item inside the scene (ms-mi → msPop) ---------- */

export function MenuItem({ z, p, i, onTap }: { z: string; p: string; i: string; onTap: () => void }) {
  // tapping a menu item opens the same glossary pop as a word token;
  // reuse MsLine's machinery by rendering a one-token line styled as menu text
  return (
    <div className="flex flex-col items-center px-1.5 py-0.5 leading-[1.15]">
      <span className="text-[14px]">{i}</span>
      <span className="[&_.ms-t]:!border-0 [&>span]:text-[20px]">
        <MsLine zh={z} onTap={onTap} />
      </span>
      <small className="text-[11px] opacity-80">{p}</small>
    </div>
  );
}
