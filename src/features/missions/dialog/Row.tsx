/** Chat rows: NPC/learner bubbles, notes, word chips, "Dịch" toggle. */
import { useState } from "react";
import { avatarSvgUri } from "@/game/entities/avatar-svg";
import { me } from "@/game/engine/state";
import { speak } from "@/services/tts";
import { MsLine } from "../MsLine";
import type { MsMission } from "../data";
import { type Msg } from "./types";

/* ---------- chat rows (msBubble / msNote) ---------- */

export function Row({ m, M, nopy, onTap }: { m: Msg; M: MsMission; nopy: boolean; onTap: () => void }) {
  if (m.k === "n") {
    const cls =
      m.cls === "story"
        ? "italic text-[#3D3E5C] bg-[#E2B14A]/[.18] border border-dashed border-[#E2B14A]"
        : m.cls === "hint"
          ? "text-[#3D3E5C] bg-[#E2B14A]/[.22] text-left self-stretch max-w-none"
          : m.cls === "beat"
            ? "font-extrabold text-[#3D3E5C] text-[13px] uppercase tracking-wide border-0 border-b-2 border-[#E4E5F0] rounded-none"
            : "";
    return <div className={`max-w-[90%] self-center rounded-xl px-3 py-1.5 text-center text-[14px] text-[#5B5A7A] ${cls}`}>{m.t}</div>;
  }
  if (m.k === "chip") {
    return (
      <div className="max-w-[90%] self-start rounded-xl bg-black/[.08] px-3 py-1.5 text-[14px] text-[#3D3E5C]">
        <MsLine zh={m.w[0]} onTap={onTap} /> {m.w[1]} – {m.w[2]}
      </div>
    );
  }
  const { who, L } = m;
  const blur = m.hid ? "pointer-events-none select-none blur-[7px]" : "";
  return (
    <div className={`flex items-end gap-2 ${who === "me" ? "justify-end" : ""}`}>
      {who === "npc" && <img className="h-[52px] w-10 flex-none object-contain" alt={M.npc.name} src={avatarSvgUri(M.npc.h, M.npc.lv, 0)} />}
      <div
        className={`relative max-w-[min(78%,440px)] rounded-[18px] border-2 bg-white px-3.5 py-2.5 ${
          who === "me" ? "rounded-br-md border-[#1C1A6B] bg-[#F0F1FA]" : "rounded-bl-md border-[#E4E5F0]"
        }`}
      >
        {who === "npc" && <small className="mb-0.5 block text-[12px] font-extrabold text-[#EA0000]">{M.npc.name}</small>}
        <div className={blur}>
          <div className="flex items-start gap-1.5">
            <button
              type="button"
              aria-label="Nghe"
              onClick={() => speak(L.zh.replace(/……|——/g, "，"))}
              className="flex-none border-0 bg-transparent p-0.5 text-[16px]"
            >
              🔊
            </button>
            <MsLine zh={L.zh} onTap={onTap} />
          </div>
          {!nopy && <div className="text-[14px] text-[#5B5A7A]">{L.py}</div>}
          {L.vi ? <ViT vi={L.vi} /> : null}
        </div>
      </div>
      {who === "me" && <img className="h-[52px] w-10 flex-none object-contain" alt="Bạn" src={avatarSvgUri(me.h || 0, 1, 0)} />}
    </div>
  );
}

/** "Dịch" toggle (ms-vi). */
export function ViT({ vi }: { vi: string }) {
  const [on, setOn] = useState(false);
  return (
    <button
      type="button"
      onClick={() => setOn(true)}
      className={`mt-1 block border-0 bg-transparent p-0 text-left text-[13px] font-bold ${on ? "font-medium text-[#5B5A7A]" : "text-[#1C1A6B]"}`}
    >
      {on ? vi : "Dịch"}
    </button>
  );
}
