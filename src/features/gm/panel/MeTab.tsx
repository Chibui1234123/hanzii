/** Hồ sơ → Tiến độ: level, streak, freezes, friends, sound, wear-by-level items (spec §15.4). */
import { useUi } from "@/stores/ui";
import { useGm, GM_FREEZE_MAX } from "@/stores/gm";
import { lvOf, AV_PER, AV_REWARDS, avatarSvgUri } from "@/game/entities/avatar-svg";
import { callHook } from "@/services/hooks";
import { sfx, gmSfxOn, setSfxOn } from "@/services/sfx";
import { dstr } from "@/lib/helpers";
import { gmTitle, gmStreak, gmToday } from "../state";
import { cardCls, ctaCls, rowCls, viCls } from "./styles";

/* ---------------- Tiến độ ---------------- */
export function MeTab({ points }: { points: number }) {
  const g = useGm((s) => s.g);
  const lv = lvOf(points);
  const cap = 20;
  const base = (lv - 1) * AV_PER;
  const s = gmStreak();
  const days: { ds: string; on: boolean; today: boolean; wd: string }[] = [];
  for (let k = 6; k >= 0; k--) {
    const d = new Date();
    d.setDate(d.getDate() - k);
    const ds = dstr(d);
    days.push({ ds, on: g.hist.includes(ds), today: k === 0, wd: ["CN", "T2", "T3", "T4", "T5", "T6", "T7"][d.getDay()] });
  }
  // missions.js `msFr` — friends table (missions feature when ported)
  const FR = callHook<Record<string, number> & { _n?: Record<string, [string, string, number, number]> }>("msFr");
  const ks = Object.keys(FR?._n || {});
  const tl = g.titles || [];

  return (
    <div>
      <div className={cardCls}>
        <div className={rowCls}>
          Lv{lv} – {gmTitle(lv)}
        </div>
        <div className="my-1.5 h-2 overflow-hidden rounded-full bg-[#E4E5F0]">
          <i className="block h-full rounded-full bg-[#EA0000]" style={{ width: `${lv >= cap ? 100 : Math.min(100, ((points - base) / AV_PER) * 100)}%` }} />
        </div>
        <p className={viCls}>
          {lv >= cap
            ? "Bạn đã đạt cấp cao nhất!"
            : `${Math.round(points - base)}/${AV_PER} điểm để lên Lv${lv + 1}${gmTitle(lv + 1) !== gmTitle(lv) ? " – danh hiệu " + gmTitle(lv + 1) : ""}`}
        </p>
      </div>

      <div className={cardCls}>
        <div className={rowCls}>🔥 Chuỗi {s} ngày – kỷ lục {g.best}</div>
        <div className="my-1.5 grid grid-cols-7 gap-1">
          {days.map((d) => (
            <div
              key={d.ds}
              className={`flex flex-col items-center gap-0.5 rounded-[10px] border py-1.5 text-[17px] ${
                d.on ? "border-[#F5A623] bg-[#FFF3E0]" : "border-[#E4E5F0]"
              } ${d.today ? "shadow-[inset_0_0_0_2px_#050349]" : ""}`}
            >
              <span>{d.on ? "🔥" : "–"}</span>
              <small className="text-[10px] text-[#5B5A7A]">{d.wd}</small>
            </div>
          ))}
        </div>
        <p className={viCls}>{gmToday() ? "✓ Hôm nay đã xong mục tiêu: 1 buổi học." : "Mục tiêu hôm nay: học xong 1 buổi để giữ chuỗi."}</p>
        <p className={viCls}>❄️ Thẻ đóng băng: {g.frz}/{GM_FREEZE_MAX} – tự giữ chuỗi nếu bạn lỡ 1 ngày. Giữ chuỗi mỗi 7 ngày nhận rương 🎁 +50 xu.</p>
        {!gmToday() && (
          <button
            type="button"
            className={ctaCls}
            onClick={() => {
              useUi.getState().closeRoom();
              setTimeout(() => callHook("cbLesson"), 50);
            }}
          >
            🎯 Làm 1 nhiệm vụ ngay
          </button>
        )}
      </div>

      {FR ? (
        <div className={cardCls}>
          <div className={rowCls}>👥 Bạn bè trong khuôn viên – {ks.length}</div>
          {!ks.length && <p className={viCls}>Làm nhiệm vụ để kết thân với Thầy Vương, Minh, Tiểu Tuyết, Tiểu Mỹ…</p>}
          {ks.map((k) => {
            const [nm, zh, h, flv] = FR._n![k];
            return (
              <div key={k} className="flex items-center gap-2.5 py-1">
                <img alt="" src={avatarSvgUri(h, flv, 0)} className="h-[42px] w-8 object-contain" />
                <b>
                  {nm} {zh}
                </b>
                <span className="ml-auto tracking-[1px] text-[#EA0000]">{"❤".repeat(FR[k] || 0) + "♡".repeat(Math.max(0, 5 - (FR[k] || 0)))}</span>
              </div>
            );
          })}
        </div>
      ) : null}

      {tl.length ? (
        <div className={cardCls}>
          <div className={rowCls}>⚔ Danh hiệu thắng Thầy Vương</div>
          <ul className="grid gap-1 text-[13px] text-[#5B5A7A]">
            {tl.map((t) => (
              <li key={t} className="font-semibold text-[#14532D]">
                ✓ {t}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className={cardCls}>
        <label className="flex items-center gap-1.5 text-[13.5px]">
          <input
            type="checkbox"
            className="h-5 w-5"
            defaultChecked={gmSfxOn()}
            onChange={(e) => {
              setSfxOn(e.target.checked);
              if (e.target.checked) sfx("ok");
            }}
          />
          {" Âm thanh khi trả lời đúng / sai"}
        </label>
      </div>

      <div className={cardCls}>
        <div className={rowCls}>Đồ mở theo cấp (tự mặc)</div>
        <ul className="grid gap-1 text-[13px] text-[#5B5A7A]">
          {AV_REWARDS.map(([l, n]) => (
            <li key={l} className={lv >= l ? "font-semibold text-[#14532D]" : ""}>
              {lv >= l ? "✓" : "🔒"} Lv{l}: {n}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
