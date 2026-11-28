/** HSK floor (hidden while GT_ONLY): words of the day for an HSK level. */
import { useEffect, useRef, useState } from "react";
import { LEVELS, PER_DAY, levelDay, unlocked, setCurLevel } from "@/lib/curriculum";
import { usePlayer } from "@/stores/player";
import { useUi } from "@/stores/ui";
import { ls } from "@/lib/storage";
import { dstr } from "@/lib/helpers";
import { WordRow } from "../../ui-bits";
import { LVN } from "@/game/world/geometry";
import { cardPriceText } from "@/lib/price";

export function LevelView({ lv, paid, onLv, onQuiz }: { lv: number; paid: boolean; onLv: (l: number) => void; onQuiz: () => void }) {
  const [, force] = useState(0);
  const all = LEVELS[lv] || [];
  const day = levelDay(lv, true);
  const n = unlocked(lv);
  const st = paid ? Math.max(0, Math.ceil(n / PER_DAY) - 1) * PER_DAY : (day - 1) * PER_DAY;
  const done = paid ? false : st >= all.length;
  const today = all.slice(st, n);
  const heard = useRef(new Set<string>());
  const key = paid ? `learn:${lv}:g${st / PER_DAY}` : `learn:${lv}:${dstr()}`;
  const award = usePlayer((s) => s.award);
  const setBuy = useUi((s) => s.setBuyOpen);

  useEffect(() => {
    setCurLevel(lv);
  }, [lv]);

  const heardRef = heard.current;

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <b className="text-[15px] text-[#050349]">
          {done ? `Đã học hết phần miễn phí ${LVN(lv)}` : paid ? `${LVN(lv)}, nhóm ${Math.ceil(n / PER_DAY)}` : `${LVN(lv)}, ngày ${day}`}
        </b>
        <span className="text-[12px] font-semibold text-[#5B5A7A]">
          {n}/{all.length} từ
        </span>
      </div>
      <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-[#EFF1F8]">
        <i className="block h-full rounded-full bg-[#EA0000]" style={{ width: `${(n / Math.max(1, all.length)) * 100}%` }} />
      </div>
      <div className="mb-3 flex gap-1.5">
        {[1, 2, 3].map((l) => (
          <button
            key={l}
            type="button"
            onClick={() => onLv(l)}
            className={`rounded-full border-2 px-3 py-1 text-[12px] font-bold ${l === lv ? "border-[#050349] bg-[#050349] text-white" : "border-[#E4E5F0] bg-white text-[#3D3E5C]"}`}
          >
            {LVN(l)}
          </button>
        ))}
      </div>
      {!done && (
        <>
          <ul>
            {today.map((w) => (
              <WordRow
                key={w[0]}
                w={w}
                onPlay={(zh) => {
                  heardRef.add(zh);
                  if (heardRef.size >= today.length) award(key, 10, "nghe đủ nhóm từ mới");
                }}
              />
            ))}
          </ul>
          <p className="mt-1.5 text-[12px] text-[#5B5A7A]">Bấm 🔊 nghe đủ {today.length} từ này để nhận +10 điểm.</p>
          {paid ? (
            n < all.length ? (
              <button
                type="button"
                className="mt-3 rounded-xl bg-[#EA0000] px-4 py-2 text-[14px] font-bold text-white"
                onClick={() => {
                  ls.set("nh:max" + lv, String(Math.min(all.length, n + PER_DAY)));
                  force((x) => x + 1);
                }}
              >
                Học 5 từ tiếp theo
              </button>
            ) : (
              <div className="mt-3 rounded-xl bg-[#F0F7F1] p-3 text-[14px] font-semibold text-[#2E7D4F]">🎉 Bạn đã mở hết {all.length} từ {LVN(lv)}.</div>
            )
          ) : n < all.length ? (
            <div className="mt-3 rounded-xl bg-[#FFF3EC] p-3 text-[14px] text-[#8A5A20]">🔒 {PER_DAY} từ tiếp theo sẽ mở vào ngày mai.</div>
          ) : null}
        </>
      )}
      <button type="button" onClick={onQuiz} className="mt-3 w-full rounded-xl bg-[#050349] py-2.5 text-[14px] font-bold text-white">
        Kiểm tra nhanh (+2 điểm mỗi câu đúng)
      </button>
      {(() => {
        const prev = all.slice(0, done ? n : st);
        return prev.length ? (
          <details className="mt-3">
            <summary className="cursor-pointer text-[13px] font-semibold text-[#5B5A7A]">Ôn lại {prev.length} từ đã học</summary>
            <ul>
              {prev.map((w) => (
                <WordRow key={w[0]} w={w} />
              ))}
            </ul>
          </details>
        ) : null;
      })()}
      {!paid && (
        <div className="mt-4 rounded-2xl bg-[#050349] p-4 text-white">
          <b>{done ? "Học tiếp trọn bộ " + LVN(lv) : "Không muốn chờ từng ngày?"}</b>
          <p className="mt-1 text-[13px] text-white/80">
            Thẻ học viên vĩnh viễn ({cardPriceText()}) cho bạn học bao nhiêu từ mỗi ngày cũng được, kèm toàn bộ tài liệu trong thư viện.
          </p>
          <div className="mt-2.5 flex gap-2">
            <button type="button" onClick={() => setBuy(true)} className="rounded-xl bg-white px-3.5 py-1.5 text-[13px] font-bold text-[#050349]">
              Mua thẻ học viên
            </button>
            <button type="button" onClick={() => useUi.getState().setAcad(true)} className="rounded-xl border border-white/50 px-3.5 py-1.5 text-[13px] font-bold text-white">
              Học lộ trình 48 bài
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Quick quiz (runQuiz) — 5 câu trắc nghiệm từ pool đã mở. */
