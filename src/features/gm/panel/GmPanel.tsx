/** Hồ sơ học viên (spec §15.4): 4 tabs Tiến độ, Cửa hàng, Thẻ từ, Giải đấu. */
import { useState } from "react";
import { useUi } from "@/stores/ui";
import { usePlayer } from "@/stores/player";
import { useGm } from "@/stores/gm";
import { me } from "@/game/engine/state";
import { keys, setTarget } from "@/game/engine/state";
import { lvOf } from "@/game/entities/avatar-svg";
import { Tabs } from "@/features/ui-bits";
import { gmTitle } from "../state";
import { CardsTab } from "./CardsTab";
import { LeagueTab } from "./LeagueTab";
import { MeTab } from "./MeTab";
import { ShopTab } from "./ShopTab";

export type GmTab = "me" | "shop" | "cards" | "league";

export function openGM(tab?: string): void {
  const lv = lvOf(usePlayer.getState().points);
  keys.clear();
  setTarget(null);
  useUi.getState().openRoom({
    mark: "⭐",
    title: "Hồ sơ học viên",
    sub: `${me.n || "Bạn"} – Lv${lv} – ${gmTitle(lv)}`,
    body: <GmPanel tab={(tab as GmTab) || "me"} />,
    variant: "default",
  });
}


export function GmPanel({ tab }: { tab: GmTab }) {
  const [t, setT] = useState<GmTab>(tab || "me");
  const points = usePlayer((s) => s.points);
  const xu = useGm((s) => (s.g, s.xu()));
  return (
    <div>
      <Tabs
        tabs={[
          ["me", "Tiến độ"],
          ["shop", "Cửa hàng"],
          ["cards", "Thẻ từ"],
          ["league", "Giải đấu"],
        ]}
        active={t}
        onPick={(k) => setT(k as GmTab)}
      />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span>💰</span>
        <b className="text-[19px]">{xu} xu</b>
        <small className="basis-full text-[12px] text-[#5B5A7A]">Xu = điểm bạn kiếm được. Mua đồ không làm giảm cấp hay thứ hạng.</small>
      </div>
      {t === "me" && <MeTab points={points} />}
      {t === "shop" && <ShopTab />}
      {t === "cards" && <CardsTab />}
      {t === "league" && <LeagueTab />}
    </div>
  );
}
