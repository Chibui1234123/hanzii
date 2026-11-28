/**
 * Lesson list dialog. GT_ONLY (spec §7.1): only the Giao tiếp floor, no floor
 * switch. The HSK floor views live in ./hsk and show only when GT_ONLY is off.
 */
import { useState } from "react";
import type { ReactNode } from "react";
import { getCurLevel } from "@/lib/curriculum";
import { campusActive } from "@/services/entitlement";
import { ls } from "@/lib/storage";
import { callHook } from "@/services/hooks";
import { Tabs } from "../ui-bits";
import { GT_ONLY } from "@/game/world/geometry";
import { LevelView } from "./hsk/LevelView";
import { Quiz } from "./hsk/Quiz";

export function LessonList() {
  const paid = campusActive();
  const initTab = GT_ONLY ? "gt" : ls.get("nh:tab") === "gt" ? "gt" : "hsk";
  const [tab, setTab] = useState<"hsk" | "gt">(initTab as "hsk" | "gt");
  const [lv, setLv] = useState(getCurLevel());
  const [quiz, setQuiz] = useState(false);

  return (
    <div>
      {!GT_ONLY && (
        <Tabs
          tabs={[
            ["hsk", "HSK 1 · 2 · 3"],
            ["gt", "Giao tiếp (mới)"],
          ]}
          active={tab}
          onPick={(k) => {
            setTab(k as "hsk" | "gt");
            ls.set("nh:tab", k);
          }}
        />
      )}
      {tab === "gt" ? (
        <GtTab lv={lv} onPickLv={setLv} />
      ) : quiz ? (
        <Quiz lv={lv} onBack={() => setQuiz(false)} />
      ) : (
        <LevelView lv={lv} paid={paid} onLv={setLv} onQuiz={() => setQuiz(true)} />
      )}
    </div>
  );
}

function GtTab({ lv, onPickLv }: { lv: number; onPickLv: (l: number) => void }) {
  const node = callHook<ReactNode>("renderGTNode", lv, onPickLv);
  return <div>{node}</div>;
}

