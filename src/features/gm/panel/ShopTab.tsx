/** Hồ sơ → Cửa hàng (spec §15.5): buy with coins; card-only items are free for card holders. */
import { useEffect, useRef } from "react";
import { useUi } from "@/stores/ui";
import { usePlayer } from "@/stores/player";
import { useGm, gmGet, gmSave, GM_FREEZE_MAX, GM_FREEZE_PRICE, type GmSlot } from "@/stores/gm";
import { me } from "@/game/engine/state";
import { lvOf } from "@/game/entities/avatar-svg";
import { emitHook } from "@/services/hooks";
import { gmXu, gmAc, GM_SHOP, GM_SLOTS, VIP_ITEMS } from "../state";
import { drawVipHat, VIP_HAT } from "../draw-vip";
import { permActive } from "@/services/entitlement";
import { gmPreview } from "../draw";
import { cardCls, ctaNavyCls, rowCls, viCls } from "./styles";

/* ---------------- Cửa hàng ---------------- */
export function Preview({ slot, id }: { slot: GmSlot; id: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    gmPreview(ref.current, slot, id);
    if (slot === "hat" && id === VIP_HAT) drawVipHat(ref.current.getContext("2d")!, 60, 44, 2.4);
  }, [slot, id]);
  return <canvas ref={ref} width={120} height={120} className="h-[84px] w-[84px]" />;
}

export function ShopTab() {
  const g = useGm((s) => s.g);
  const points = usePlayer((s) => s.points);
  const lv = lvOf(points);
  const xu = useGm((s) => (s.g, s.xu()));

  const equip = (slot: GmSlot, id: number) => {
    const G = { ...gmGet(), eq: { ...gmGet().eq } };
    G.eq[slot] = id;
    gmSave(G);
    me.ac = gmAc();
    emitHook("sendMove", true);
  };

  const buy = (slot: GmSlot, it: [number, string, number, number, (string | undefined)?]) => {
    const [id, name, price] = it;
    if (gmXu() < price) return useUi.getState().toast("Chưa đủ xu");
    const G = { ...gmGet(), eq: { ...gmGet().eq }, own: [...gmGet().own] };
    G.spent += price;
    G.own.push(slot + ":" + id);
    G.eq[slot] = id;
    gmSave(G);
    me.ac = gmAc();
    emitHook("sendMove", true);
    useUi.getState().toast(`Đã mua ${name}!`);
  };

  return (
    <div>
      {GM_SLOTS.map((slot) => {
        const cur = g.eq[slot] || 0;
        const items = ([[0, "Không dùng", 0, 1]] as typeof GM_SHOP.hat.items).concat(GM_SHOP[slot].items);
        return (
          <div key={slot} className={cardCls}>
            <div className={rowCls}>{GM_SHOP[slot].name}</div>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(130px,1fr))] gap-2.5">
              {items.map((it) => {
                const [id, name, price, need] = it;
                const key = slot + ":" + id;
                const vipItem = VIP_ITEMS.has(key);
                const own = id === 0 || g.own.includes(key) || (vipItem && permActive());
                const lock = lv < need;
                const on = cur === id;
                return (
                  <div
                    key={key}
                    className={`flex flex-col items-center gap-1.5 rounded-xl border p-2 text-center ${
                      on ? "border-[#2E9E5B] shadow-[inset_0_0_0_2px_#2E9E5B]" : "border-[#E4E5F0]"
                    } ${lock ? "opacity-60" : ""}`}
                  >
                    <Preview slot={slot} id={id} />
                    <b className="text-[13px]">{name}</b>
                    {on ? (
                      <button type="button" disabled className="rounded-xl border border-[#E4E5F0] px-2 py-1.5 text-[12.5px] font-semibold opacity-70">
                        Đang dùng
                      </button>
                    ) : own ? (
                      <button type="button" onClick={() => equip(slot, id)} className="rounded-xl bg-[#050349] px-2 py-1.5 text-[12.5px] font-bold text-white">
                        Dùng
                      </button>
                    ) : vipItem ? (
                      <button type="button" onClick={() => useUi.getState().setBuyOpen(true)} className="rounded-xl bg-[#E2B14A] px-2 py-1.5 text-[12.5px] font-bold text-[#050349]">
                        Mở bằng thẻ
                      </button>
                    ) : lock ? (
                      <button type="button" disabled className="rounded-xl bg-[#EA0000] px-2 py-1.5 text-[12.5px] font-bold text-white opacity-55">
                        🔒 Cần Lv{need}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={xu < price}
                        title={xu < price ? "Chưa đủ xu" : undefined}
                        onClick={() => buy(slot, it)}
                        className="rounded-xl bg-[#EA0000] px-2 py-1.5 text-[12.5px] font-bold text-white disabled:opacity-55"
                      >
                        Mua – {price} xu
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
      <div className={cardCls}>
        <div className={rowCls}>Vật phẩm</div>
        <p className={viCls}>❄️ Thẻ đóng băng giữ chuỗi khi lỡ 1 ngày. Đang có {g.frz}/{GM_FREEZE_MAX}.</p>
        <button
          type="button"
          className={ctaNavyCls}
          disabled={g.frz >= GM_FREEZE_MAX || xu < GM_FREEZE_PRICE}
          onClick={() => {
            const G = { ...gmGet() };
            if (G.frz >= GM_FREEZE_MAX || gmXu() < GM_FREEZE_PRICE) return;
            G.spent += GM_FREEZE_PRICE;
            G.frz++;
            gmSave(G);
            useUi.getState().toast("Đã mua 1 thẻ đóng băng ❄️");
          }}
        >
          Mua thẻ đóng băng – {GM_FREEZE_PRICE} xu
        </button>
      </div>
    </div>
  );
}
