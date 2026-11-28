/** Fanpage easel in Nhà sinh hoạt: "Nhắn NowHanzi – FANPAGE" (spec §11, §25 H). */
import { FB_EASEL } from "@/game/scenes/geometry-rooms";

export function drawEasel(ctx: CanvasRenderingContext2D): void {
  const { x, y } = FB_EASEL;
  ctx.save();
  ctx.strokeStyle = "#7A4E2D";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - 20, y + 10);
  ctx.lineTo(x, y - 70);
  ctx.lineTo(x + 20, y + 10);
  ctx.moveTo(x, y - 70);
  ctx.lineTo(x, y + 6);
  ctx.stroke();
  ctx.fillStyle = "#FFF8EC";
  ctx.strokeStyle = "#EA0000";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x - 36, y - 62, 72, 50, 6);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#EA0000";
  ctx.font = '800 9.5px "Be Vietnam Pro",sans-serif';
  ctx.fillText("Nhắn NowHanzi", x, y - 46);
  ctx.fillStyle = "#050349";
  ctx.font = '800 11px "Be Vietnam Pro",sans-serif';
  ctx.fillText("FANPAGE", x, y - 30);
  ctx.restore();
}
