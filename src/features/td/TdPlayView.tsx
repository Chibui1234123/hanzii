/** Duel game: live score bar, waiting for the opponent, result (spec §13.5). */
import { toast } from "@/stores/ui";
import { callHook } from "@/services/hooks";
import { GameOnly } from "@/features/games/Games";
import { NhIcon } from "@/lib/icons";
import { useTd, type TdState } from "./state";
import { getTd, tdLeave, tdOpp, tdOppStat, tdPanel, tdSec } from "./index";
import { CTA_GHOST, CTA_NAVY } from "./view-styles";

/* ================= tdStart body: vs bar + game/wait/result ================= */

/** td.js `tdStart` body — `td-vs` bar + game pane (swaps to wait/result). */
export function TdPlay() {
  const sub = useTd((s) => s.playSub);
  const S = getTd();
  if (!S) return null;
  return (
    <div>
      <VsBar />
      {sub === "game" ? (
        <GameOnly id={S.id} lv={S.lv} again={() => tdPanel(S.id, S.lv)} board={() => callHook("openBoard")} />
      ) : sub === "wait" ? (
        <WaitMe S={S} />
      ) : (
        <TdResultView S={S} />
      )}
    </div>
  );
}

/** td.js `tdPaintVs` — live progress rows for both sides. */
export function VsBar() {
  useTd((s) => s.seq); // repaint on every bump (tdProg/opp updates)
  const S = getTd();
  if (!S) return null;
  const tot = S.tot || 6;
  const ot = tdOppStat(tdOpp());
  const row = (nm: string, k: number, ok: number, dn: number | undefined, me_: boolean) => (
    <div key={me_ ? "me" : "opp"} className={`flex items-center gap-2 rounded-xl px-2 py-1 ${me_ ? "bg-[#F6F4EF]" : ""}`}>
      <span className="w-20 shrink-0 truncate text-[12px] font-bold text-[#3D3E5C]">{nm}</span>
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#E4E5F0]">
        <i className={`block h-full rounded-full transition-all ${me_ ? "bg-[#EA0000]" : "bg-[#050349]"}`} style={{ width: `${Math.min(100, Math.round((k / tot) * 100))}%` }} />
      </div>
      <span className="w-16 shrink-0 text-right text-[12px] font-semibold text-[#5B5A7A]">{dn ? `${ok}/${tot} ✓` : `${ok} đúng`}</span>
    </div>
  );
  return (
    <div className="mb-3 space-y-1">
      {row("Bạn", S.k || 0, S.ok || 0, S.dn, true)}
      {S.role === "async" ? (
        S.target ? (
          <div className="px-2 text-[12px] font-semibold text-[#8A8FA8]">
            Cần vượt: {S.target.ok}/{S.target.tot} đúng trong {tdSec(S.target.ms)} giây
          </div>
        ) : null
      ) : ot ? (
        row(S.oppName || "Bạn đấu", ot.k || 0, ot.ok || 0, ot.dn, false)
      ) : (
        <div className="px-2 text-[12px] font-semibold text-[#8A8FA8]">Bạn đấu đã rời phòng</div>
      )}
    </div>
  );
}

/** td.js `.td-waitme` — finished, waiting for the opponent. */
export function WaitMe({ S }: { S: TdState }) {
  return (
    <div>
      <div className="py-4 text-center text-[16px] font-bold text-[#050349]">
        Bạn xong rồi: {S.ok}/{S.tot} đúng, {tdSec(S.ms)} giây
      </div>
      <p className="text-center text-[13px] text-[#5B5A7A]">Chờ {S.oppName || "bạn đấu"} về đích…</p>
    </div>
  );
}

/** td.js `tdResult` — head, score table, challenge code, replay buttons. */
export function TdResultView({ S }: { S: TdState }) {
  const res = useTd((s) => s.res);
  if (!res) return null;
  const copy = () => {
    try {
      void navigator.clipboard.writeText(res.codeText || res.code || "").then(() => toast("Đã chép lời thách đấu"));
    } catch {
      /* noop */
    }
  };
  return (
    <div>
      <div className={`mb-3 flex flex-col items-center gap-1 rounded-2xl p-4 text-center ${res.win ? "bg-[#FFF6E3]" : "bg-[#F6F4EF]"}`}>
        <NhIcon name={res.win ? "trophy" : "swords"} cls={res.win ? "red" : "navy"} />
        <b className="text-[16px] text-[#050349]">{res.head}</b>
        <div className="mt-2 w-full max-w-xs space-y-1">
          {res.rows.map((r) => (
            <div key={r.n} className={`flex items-center justify-between rounded-lg px-3 py-1.5 text-[13px] ${r.me ? "bg-white font-bold" : ""}`}>
              <span className="text-[#3D3E5C]">{r.n}</span>
              <b className="text-[#050349]">
                {r.ok}/{r.tot}
              </b>
              <span className="text-[#5B5A7A]">{tdSec(r.ms)} giây</span>
            </div>
          ))}
        </div>
      </div>
      {res.code ? (
        <div className="mb-3 flex flex-col items-center gap-1 rounded-2xl bg-[#F6F4EF] p-4">
          <small className="text-[11px] font-semibold uppercase tracking-wide text-[#8A8FA8]">{res.codeLabel}</small>
          <b className="font-mono text-[15px] tracking-wider text-[#050349]">{res.code}</b>
          <button type="button" onClick={copy} className="mt-1 rounded-full bg-[#050349] px-3 py-1 text-[12px] font-bold text-white">
            Chép lời thách
          </button>
        </div>
      ) : null}
      <div className="flex gap-2">
        <button type="button" onClick={() => tdPanel(S.id, S.lv)} className={CTA_NAVY + " flex-1"}>
          Thách đấu tiếp
        </button>
        <button
          type="button"
          onClick={() => {
            tdLeave();
            callHook("openGame", S.id);
          }}
          className={CTA_GHOST + " flex-1"}
        >
          Chơi một mình
        </button>
      </div>
    </div>
  );
}
