/** Header text per screen type and the screen switch. */
import { type DuoEx } from "../engine";
import { ExBlank, ExTiles, ExTrans } from "./ExBuild";
import { ExScene, ExTeach } from "./ExIntro";
import { ExQuiz, ExSpeak } from "./ExQuiz";
import { ExMean, ExRuleQ, ruleqItem } from "./ExRuleQ";
import { ExRule, ExTone, ExToneQ, ExToneW } from "./ExTone";
import { ExListen, ExMatch } from "./ExWords";
import { type Ctx } from "./types";

/* ---------- headers (duoShell title/badge per branch) ---------- */
export function exHeader(e: DuoEx): { title: string; badge?: string } {
  switch (e.t) {
    case "scene":
      return { title: "Nghe hội thoại", badge: "ÔN" };
    case "tonew":
      return { title: "Nghe và chọn đúng thanh" };
    case "teach":
      return { title: "Từ mới", badge: "HỌC" };
    case "tone":
      return { title: "Bốn thanh điệu", badge: "PHÁT ÂM" };
    case "toneq":
      return { title: "Nghe và chọn đúng thanh" };
    case "rule":
      return { title: e.r!.t, badge: e.g ? "MẪU CÂU" : "PHÁT ÂM" };
    case "ruleq": {
      const r = ruleqItem(e);
      if (r && /^→/.test(r[2] || "")) return { title: `“${r[0]}” khi nói thật đọc là?` };
      return { title: "Nghe và chọn câu đúng" };
    }
    case "mean":
      return { title: "Chọn nghĩa đúng", badge: e.isNew ? "TỪ MỚI" : "" };
    case "listen":
      return { title: "Nghe và chọn chữ đúng", badge: e.isNew ? "TỪ MỚI" : "" };
    case "match":
      return { title: "Ghép cặp từ" };
    case "tiles":
      return { title: "Viết câu này bằng tiếng Trung" };
    case "trans":
      return { title: "Câu này nghĩa là gì?" };
    case "blank":
      return { title: "Điền vào chỗ trống" };
    case "quiz":
      return { title: "Chọn câu phù hợp" };
    case "speak":
      return { title: "Nói câu này" };
    default:
      return { title: "" };
  }
}

export function ExBody({ e, ctx }: { e: DuoEx; ctx: Ctx }) {
  switch (e.t) {
    case "scene":
      return <ExScene e={e} ctx={ctx} />;
    case "tonew":
      return <ExToneW e={e} ctx={ctx} />;
    case "teach":
      return <ExTeach e={e} ctx={ctx} />;
    case "tone":
      return <ExTone e={e} ctx={ctx} />;
    case "toneq":
      return <ExToneQ e={e} ctx={ctx} />;
    case "rule":
      return <ExRule e={e} ctx={ctx} />;
    case "ruleq":
      return <ExRuleQ e={e} ctx={ctx} />;
    case "mean":
      return <ExMean e={e} ctx={ctx} />;
    case "listen":
      return <ExListen e={e} ctx={ctx} />;
    case "match":
      return <ExMatch e={e} ctx={ctx} />;
    case "tiles":
      return <ExTiles e={e} ctx={ctx} />;
    case "trans":
      return <ExTrans e={e} ctx={ctx} />;
    case "blank":
      return <ExBlank e={e} ctx={ctx} />;
    case "quiz":
      return <ExQuiz e={e} ctx={ctx} />;
    case "speak":
      return <ExSpeak e={e} ctx={ctx} />;
    default:
      return null;
  }
}
