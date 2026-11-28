/**
 * Arcade on the campus map (spec §5, §13): white fence with the red arch
 * gate, the Đập chữ hopscotch (一二三四), and a label over each booth with its
 * name and the weekly record; "Lượt miễn phí!" over the wheel.
 */
import { ARCH, BOOTHS, CAROUSEL, BALLOONS, FENCE_X, GATE, HOP } from "@/game/world/geometry";
import { callHook } from "@/services/hooks";
import type { HvDoc } from "@/features/social/community/types";
import { ARC, type ArcId } from "./data";
import { freeSpinsLeft, weekHolder } from "./store";

function fence(ctx: CanvasRenderingContext2D, y1: number, y2: number): void {
  ctx.fillStyle = "#FFFFFF";
  ctx.strokeStyle = "rgba(0,0,0,.18)";
  for (let y = y1; y < y2; y += 18) {
    ctx.fillRect(FENCE_X - 3, y, 6, 14);
    ctx.strokeRect(FENCE_X - 3, y, 6, 14);
  }
  ctx.fillRect(FENCE_X - 5, y1, 10, 3);
  ctx.fillRect(FENCE_X - 5, y2 - 6, 10, 3);
}

function gate(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = "#C8102E";
  [GATE.y1, GATE.y2].forEach((y) => ctx.fillRect(ARCH.x + 10, y - 22, 10, 30));
  ctx.strokeStyle = "#C8102E";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(ARCH.x + 15, (GATE.y1 + GATE.y2) / 2, (GATE.y2 - GATE.y1) / 2, -Math.PI / 2, Math.PI / 2, true);
  ctx.stroke();
  ctx.lineWidth = 1;
}

function hopscotch(ctx: CanvasRenderingContext2D): void {
  const w = (HOP.x2 - HOP.x1) / 4;
  ctx.font = '600 22px "Noto Serif SC",serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ["一", "二", "三", "四"].forEach((t, i) => {
    const x = HOP.x1 + i * w;
    ctx.fillStyle = i % 2 ? "#FFE7A8" : "#FFFFFF";
    ctx.fillRect(x + 3, HOP.y1 + 6, w - 6, HOP.y2 - HOP.y1 - 12);
    ctx.fillStyle = "#C8102E";
    ctx.fillText(t, x + w / 2, (HOP.y1 + HOP.y2) / 2);
  });
}

function label(ctx: CanvasRenderingContext2D, x: number, y: number, top: string, sub: string): void {
  ctx.font = '700 12px "Be Vietnam Pro",sans-serif';
  ctx.textAlign = "center";
  const w = Math.max(ctx.measureText(top).width, ctx.measureText(sub).width) + 16;
  ctx.fillStyle = "rgba(5,3,73,.82)";
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - 16, w, sub ? 32 : 20, 8);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.fillText(top, x, y - 5);
  if (sub) {
    ctx.font = '600 10.5px "Be Vietnam Pro",sans-serif';
    ctx.fillStyle = "#FFE7A8";
    ctx.fillText(sub, x, y + 9);
  }
}

export function drawArcade(ctx: CanvasRenderingContext2D): void {
  fence(ctx, 50, GATE.y1 - 22);
  fence(ctx, GATE.y2 + 10, 990);
  gate(ctx);
  hopscotch(ctx);
  const docs = callHook<HvDoc[]>("commDocs") || [];
  const rec = (id: ArcId) => {
    const h = weekHolder(id, docs);
    return h ? `Kỷ lục tuần: ${h.name} ${h.s}` : "";
  };
  // the map art already shows g1–g4 and the wheel names: only add the weekly record / free spin
  BOOTHS.forEach((b) => {
    const r = rec(b.id as ArcId);
    if (r) label(ctx, b.x + b.w / 2, b.y - 12, r, "");
  });
  label(ctx, BALLOONS.x, BALLOONS.y - 70, ARC.g5.name, rec("g5"));
  label(ctx, (HOP.x1 + HOP.x2) / 2, HOP.y1 - 16, ARC.g6.name, rec("g6"));
  if (freeSpinsLeft() > 0) label(ctx, CAROUSEL.x, CAROUSEL.y - CAROUSEL.r - 14, "Lượt miễn phí!", "");
}
