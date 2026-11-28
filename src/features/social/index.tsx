/**
 * Social feature — port of community.js + gt/cdq.js + roleplay.js + gt/fb.js.
 * Import for side effects: registers all hooks consumed by Board, navigation,
 * presence runtime, award multiplier and painters.
 */
import type { ReactNode } from "react";
import { registerHook, onHook } from "@/services/hooks";
import { onEntChange } from "@/services/entitlement";
import { sendMove } from "@/services/presence/runtime";
import { me } from "@/game/engine/state";
import { usePlayer } from "@/stores/player";
import { lvOf } from "@/game/entities/avatar-svg";
import type { PlayerState } from "@/types/player";
import type { Word } from "@/types/lesson";

import {
  commSync, commAbsorb, commDocs, commTotal, hasComm, GP, gpStats, studyHour, classMates, wkPoints, gpCode, newbieTok, cuidNow, resetSyncSig, bumpSocial,
} from "./community";
import { WeekBoard, GroupPanel, cdBoard, cdOpenTable } from "./community-ui/index";
import { GreetHost } from "./greet-ui";
import { drawCDTables2, drawCDTables, cdItem, drawComm } from "./painters";
import { drawEasel } from "./fb/easel";
import { cdTableLabel, cdSit, cdPickGame, cdPlay, cdqAnswer, cdqLoop, cdqFinish, PlayerStrip, CdqStage } from "./cdq";
import {
  cdqGet, cdqSet, cdqRand, cdqPool, cdqShuf, cdqBuild, cdqDur, cdqHumans,
  cdqActiveAt, cdqAt, cdqSend, cdqLeave, cdqBotScore, cdqPlayers,
  type CdqPlayerRow,
} from "./cdq-core";
import { openRoleplay } from "./roleplay";
import { fbOpen, fbNudge, fbSeen, fbLine, fbStat, fbProgress, fbText, fbGo, FbNudgeHost, type FbKind } from "./fb";

/* ---------- community ---------- */
registerHook("studyHour", () => studyHour());
registerHook("classMates", () => classMates());
registerHook("wkRoll", () => wkPoints());
registerHook("commDocs", () => commDocs());
/* readers used by Mục tiêu hôm nay, Hồ sơ → Giải đấu and the group line (were never registered) */
registerHook("cDocs", () => commDocs());
registerHook("cdb", () => hasComm());
registerHook("commOk", () => hasComm());
registerHook("commTotal", () => commTotal());
registerHook("wkPoints", () => wkPoints());
registerHook("gpInfo", () => (GP.code ? { code: GP.code, name: GP.name } : null));
registerHook("gpStats", () => gpStats());
registerHook("weekBoard", () => <WeekBoard /> as ReactNode);
registerHook("gpRender", () => <GroupPanel /> as ReactNode);
registerHook("cdBoard", () => cdBoard());
registerHook("cdOpenTable", (i) => cdOpenTable(Number(i)));
registerHook("gpCode", () => gpCode());
registerHook("newbieTok", () => newbieTok());
registerHook("cuid", () => cuidNow());
onHook("commSync", () => commSync());
// on entering: publish my row now, so others' boards show me even before I earn points
usePlayer.subscribe((s, prev) => {
  if (s.entered && !prev.entered) {
    resetSyncSig();
    commSync();
  }
});
onHook("scoresLoaded", () => bumpSocial()); // shared table loaded → redraw open boards
// card activated (here or loaded from another device): show ★ on boards and to others now
onEntChange(() => {
  commSync();
  sendMove(true);
});
onHook("commAbsorb", (o, pr) => commAbsorb(o as PlayerState, pr as Record<string, unknown>));

/* ---------- cdq ---------- */
registerHook("cdTableLabel", (i) => cdTableLabel(Number(i)));
registerHook("cdSit", (i) => cdSit(Number(i)));
registerHook("cdPickGame", (i, gm) => cdPickGame(Number(i), String(gm || "")));
registerHook("cdPlay", (i, fresh, g, gm) => cdPlay(Number(i), !!fresh, String(g || "do"), String(gm || "")));
registerHook("cdqRand", (s) => cdqRand(Number(s)));
registerHook("cdqPool", () => cdqPool() as Word[]);
registerHook("cdqShuf", (a, R) => cdqShuf(a as unknown[], R as () => number));
registerHook("cdqBuild", (s, g) => cdqBuild(Number(s), String(g || "do")));
registerHook("cdqDur", (g) => cdqDur(String(g || "do")));
registerHook("cdqHumans", () => cdqHumans());
registerHook("cdqActiveAt", (i) => cdqActiveAt(Number(i)));
registerHook("cdqAt", (i) => cdqAt(Number(i)));
registerHook("cdqSend", () => cdqSend());
registerHook("cdqLeave", () => cdqLeave());
registerHook("cdqBotScore", (b, j, a) => cdqBotScore(b as never, Number(j), a as { at: number; ok: boolean }));
registerHook("cdqPlayers", () => cdqPlayers(lvOf, me.h || 0, me.n, usePlayer.getState().points));
registerHook("cdqGet", () => cdqGet());
registerHook("cdqSet", (v) => cdqSet(v as never));
registerHook("cdqAnswer", (k, ok, bonus) => cdqAnswer(Number(k), !!ok, Number(bonus) || 0));
registerHook("cdqLoop", () => cdqLoop());
registerHook("cdqEnd", () => cdqFinish());
registerHook("cdqPaintPlayers", (rows) => (<PlayerStrip rows={rows as never} />) as ReactNode);
registerHook("cdqRender", (k) => (<CdqStage k={Number(k)} />) as ReactNode);

/* ---------- painters ---------- */
registerHook("cdItem", (ctx, k, x, y) => cdItem(ctx as CanvasRenderingContext2D, Number(k), Number(x), Number(y)));
const drawHouse = (ctx: unknown, now: unknown) => {
  drawCDTables2(ctx as CanvasRenderingContext2D, Number(now));
  drawEasel(ctx as CanvasRenderingContext2D); // Fanpage easel (spec §11)
};
registerHook("drawCDTables2", drawHouse);
registerHook("drawClub", drawHouse);
registerHook("drawCDTables", (ctx, now) => drawCDTables(ctx as CanvasRenderingContext2D, Number(now)));
registerHook("drawComm", (ctx, now) => drawComm(ctx as CanvasRenderingContext2D, Number(now)));

/* ---------- roleplay ---------- */
registerHook("openRoleplay", () => openRoleplay());

/* ---------- fanpage ---------- */
registerHook("fbOpen", (src) => fbOpen(src as string | undefined));
registerHook("fbNudge", (key, msg, kind) => fbNudge(String(key), String(msg), kind === "buy" ? "buy" : "fb"));
registerHook("fbSeen", () => fbSeen());
registerHook("fbLine", (src) => fbLine(String(src || "")));
registerHook("fbStat", (k, f) => fbStat(String(k), f === "s" ? "s" : "c"));
registerHook("fbProgress", () => fbProgress());
registerHook("fbText", (kind, src) => fbText(fbKind(kind), String(src)));
registerHook("fbGo", (kind, src) => fbGo(fbKind(kind), String(src)));

function fbKind(k: unknown): FbKind {
  return k === "code" || k === "buy" ? k : "tv";
}

/* ---------- mounted hosts (greet card + fb nudge) ---------- */
export function SocialHosts() {
  return (
    <>
      <GreetHost />
      <FbNudgeHost />
    </>
  );
}

export type { CdqPlayerRow };
