/**
 * Draft lessons 6–30 (Nhập môn 1 + Nhập môn 2) join the course (decision
 * 26/11: classes 1–2 open for everyone, only Cơ sở locked). Content is the
 * "bản nháp nội dung NowHanzi" from the v79 unlock-all build
 * (tuy-chon-ban-mo-khoa-toan-bo, lessons-6-55; pinyin generated, a teacher
 * should review it). As in v79, pronunciation rules are borrowed from
 * lessons 1–5 (rule pair n*2, n*2+1) and the mission / roleplay scenes join
 * MS_SCN. The data are plain JSON (`?raw`) so the type checker skips them.
 * Imported first in main.tsx, so every module sees the full lesson list.
 */
import type { GtLesson } from "@/types/gt";
import { GT_LESSONS } from "./gt-data";
import { MS_SCN } from "@/features/missions/data";
import L6 from "./gt-drafts/lessons-6-15.json?raw";
import L16 from "./gt-drafts/lessons-16-30.json?raw";
import SCN from "./gt-drafts/scenes-6-30.json?raw";

type Draft = Omit<GtLesson, "rules"> & { pronH?: string; pronP?: string; draft?: boolean };

const R = [1, 2, 3, 4, 5].flatMap((i) => GT_LESSONS[i].rules);
const drafts = { ...(JSON.parse(L6) as Record<string, Draft>), ...(JSON.parse(L16) as Record<string, Draft>) };

Object.entries(drafts).forEach(([k, l]) => {
  const n = Number(k);
  if (GT_LESSONS[n]) return;
  GT_LESSONS[n] = { ...l, rules: [R[(n * 2) % R.length], R[(n * 2 + 1) % R.length]] } as GtLesson;
});

Object.entries(JSON.parse(SCN) as Record<string, [string, string, string, string]>).forEach(([k, v]) => {
  if (!MS_SCN[k]) MS_SCN[k] = v;
});
