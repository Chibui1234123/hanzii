/** Hồ sơ → Thẻ từ: word card collection and the 60-second challenge (spec §15.4). */
import { useGm } from "@/stores/gm";
import { callHook } from "@/services/hooks";
import { speak } from "@/services/tts";
import { GT_LESSONS, gtLabel } from "@/data/gt-data";
import { cardCls, ctaCls, rowCls, viCls } from "./styles";

/* ---------------- bộ sưu tập thẻ ---------------- */
export function CardsTab() {
  const c = useGm((s) => s.cards);
  let tot = 0,
    own = 0;
  Object.values(GT_LESSONS).forEach((L) =>
    L.words.forEach((w) => {
      tot++;
      if (c.own[w[0]]) own++;
    }),
  );

  return (
    <div>
      <div className={cardCls}>
        <div className={rowCls}>🃏 Bộ sưu tập thẻ từ – {own}/{tot}</div>
        <p className={viCls}>
          Thẻ sáng lên khi bạn trả lời đúng từ đó trong Thử thách 60 giây, khởi động của Thầy Vương hoặc Cổng thử thách. Nghe ở Từ mới thì thẻ hiện
          mờ. Đủ bộ một bài +20 xu.
        </p>
        <button type="button" className={ctaCls} onClick={() => callHook("gmBlitz")}>
          ⚡ Thử thách 60 giây để sưu tầm
        </button>
      </div>
      {Object.keys(GT_LESSONS)
        .map(Number)
        .sort((a, b) => a - b)
        .map((n) => {
          const L = GT_LESSONS[n];
          const o = L.words.filter((w) => c.own[w[0]]).length;
          return (
            <div key={n} className={cardCls}>
              <div className={rowCls}>
                {gtLabel(n)} – {L.title} – {o}/{L.words.length}
                {c.sets[n] ? " – ✓ Đủ bộ" : ""}
              </div>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(92px,1fr))] gap-1.5">
                {L.words.map((w) => {
                  const st = c.own[w[0]] ? "own" : c.seen[w[0]] ? "seen" : "none";
                  return (
                    <button
                      key={w[0]}
                      type="button"
                      onClick={() => {
                        if (st !== "none") speak(w[0]);
                      }}
                      className={`flex min-h-[96px] flex-col items-center gap-0.5 rounded-xl border px-1 py-2 ${
                        st === "own"
                          ? "border-[#F5A623] bg-gradient-to-b from-[#FFF8E1] to-white shadow-[0_2px_0_#F5A623]"
                          : st === "seen"
                            ? "border-[#E4E5F0] bg-white opacity-60"
                            : "border-[#E4E5F0] bg-white opacity-40"
                      }`}
                    >
                      <span className={`font-['Noto_Serif_SC',serif] text-2xl leading-[1.2] ${st === "none" ? "text-[#5B5A7A]" : "text-[#EA0000]"}`}>
                        {st === "none" ? "?" : w[0]}
                      </span>
                      <small className="text-[10.5px] text-[#5B5A7A]">{st === "own" ? w[1] : st === "seen" ? "đã nghe" : "chưa có"}</small>
                      <i className="text-[11px] not-italic leading-[1.25]">{st === "own" ? w[2] : ""}</i>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
    </div>
  );
}
