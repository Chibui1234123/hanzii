/** Thử thách end screens: stamp, points, accuracy, time, next buttons (spec §7.4). */
import { gtLabel } from "@/data/gt-data";
import { useGm } from "@/stores/gm";
import { useUi } from "@/stores/ui";
import { callHook } from "@/services/hooks";
import { gtStarTxt, gtStars, setGt, classOf } from "@/features/gt/scene/core";
import { type Ctx } from "./types";

/* ---------- end screen (duoEnd / libEnd) ---------- */
export interface EndInfo {
  xp: number;
  acc: number;
  sec: number;
  perfect: boolean;
  nb: number;
  nextN: number;
}

export function DuoEnd({ ctx, info }: { ctx: Ctx; info: EndInfo }) {
  const { n, b } = ctx.S;
  const mid = callHook<string>("msIdFor", n, b);
  const MM = mid ? callHook<{ title: string }>("msGet", mid) : null;
  const streak = useGm.getState().streak();
  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-col items-center justify-center gap-3.5 text-center">
      <div
        className="my-4 grid h-[110px] w-[110px] rotate-[-6deg] place-items-center rounded-xl border-[5px] border-double border-[#C8102E] bg-[#C8102E]/5 font-['Noto_Serif_SC',serif] text-[34px] font-black leading-[1.05] text-[#C8102E]"
        style={{ writingMode: "vertical-rl" }}
        lang="zh-CN"
      >
        {info.perfect ? "满分" : "完成"}
      </div>
      <h3 className="text-[24px] font-extrabold text-[#14163A]">{info.perfect ? "Hoàn hảo!" : "Hoàn thành buổi học!"}</h3>
      <div className="flex flex-wrap justify-center gap-3">
        {(
          [
            [`+${info.xp}`, "Điểm", "#FFC800"],
            [`${info.acc}%`, "Chính xác", "#0F766E"],
            [`${Math.floor(info.sec / 60)}:${String(info.sec % 60).padStart(2, "0")}`, "Thời gian", "#1C1A6B"],
          ] as [string, string, string][]
        ).map(([v, l, c]) => (
          <div key={l} className="w-[120px] overflow-hidden rounded-2xl border-2" style={{ borderColor: c }}>
            <small className="block px-1 py-1 text-[12px] font-extrabold uppercase text-white" style={{ background: c }}>
              {l}
            </small>
            <b className="block px-1 py-3 text-[22px] text-[#14163A]">{v}</b>
          </div>
        ))}
      </div>
      <p className="text-[13.5px] text-[#6B7085]">
        {`🔥 Chuỗi ${streak} ngày – ${gtStarTxt(gtStars(n))} ${gtLabel(n)}`}
      </p>
      <div className="mt-2 flex w-full flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => {
            setGt({ cur: n, buoi: b, buoiFor: n, step: "goal" });
            callHook("openGTClass", classOf(n));
          }}
          className="rounded-xl border-2 border-[#E3E6EF] px-4 py-3 text-[14px] font-bold text-[#6B7085]"
        >
          📚 Giáo trình
        </button>
        <button
          type="button"
          autoFocus
          onClick={() => {
            if (MM) callHook("msStart", mid);
            else if (info.nb) callHook("duoStart", n, info.nb);
            else if (info.nextN) callHook("duoStart", info.nextN, 1);
            else useUi.getState().closeRoom();
          }}
          className="ml-auto min-w-[150px] rounded-2xl bg-[#EA0000] px-6 py-3.5 text-[16px] font-extrabold uppercase tracking-wide text-white shadow-[0_4px_0_#A61E22]"
        >
          {MM ? `🎯 Vào nhiệm vụ: ${MM.title} →` : info.nb ? `Học Buổi ${info.nb} →` : info.nextN ? `Sang ${gtLabel(info.nextN)} →` : "Xong"}
        </button>
      </div>
    </div>
  );
}

export function ReviewEnd({ ctx }: { ctx: Ctx }) {
  /* fallback end screen for review sessions when lib.js' libEnd isn't around */
  const sec = Math.round((Date.now() - ctx.S.t0) / 1000);
  const acc = Math.round((100 * (ctx.S.total - ctx.S.wrong)) / Math.max(1, ctx.S.total));
  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-col items-center justify-center gap-3.5 text-center">
      <div
        className="my-4 grid h-[110px] w-[110px] rotate-[-6deg] place-items-center rounded-xl border-[5px] border-double border-[#C8102E] bg-[#C8102E]/5 font-['Noto_Serif_SC',serif] text-[34px] font-black leading-[1.05] text-[#C8102E]"
        style={{ writingMode: "vertical-rl" }}
        lang="zh-CN"
      >
        {acc >= 90 ? "好" : "练"}
      </div>
      <h3 className="text-[24px] font-extrabold text-[#14163A]">{`Xong – ${ctx.S.rvTitle || "Ôn tập"}`}</h3>
      <div className="flex flex-wrap justify-center gap-3">
        <div className="w-[120px] overflow-hidden rounded-2xl border-2 border-[#0F766E]">
          <small className="block bg-[#0F766E] px-1 py-1 text-[12px] font-extrabold uppercase text-white">Chính xác</small>
          <b className="block px-1 py-3 text-[22px] text-[#14163A]">{`${acc}%`}</b>
        </div>
        <div className="w-[120px] overflow-hidden rounded-2xl border-2 border-[#1C1A6B]">
          <small className="block bg-[#1C1A6B] px-1 py-1 text-[12px] font-extrabold uppercase text-white">Thời gian</small>
          <b className="block px-1 py-3 text-[22px] text-[#14163A]">{`${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`}</b>
        </div>
      </div>
      <button
        type="button"
        autoFocus
        onClick={() => useUi.getState().closeRoom()}
        className="mt-2 min-w-[150px] rounded-2xl bg-[#EA0000] px-6 py-3.5 text-[16px] font-extrabold uppercase tracking-wide text-white shadow-[0_4px_0_#A61E22]"
      >
        Về thư viện
      </button>
    </div>
  );
}
