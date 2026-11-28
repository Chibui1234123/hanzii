/** Card-only hat "Mũ Trạng nguyên" (spec §15.5): black scholar hat with two side wings and a gold band. */
type Ctx = CanvasRenderingContext2D;

export const VIP_HAT = 5;

export function drawVipHat(c: Ctx, x: number, y: number, s: number): void {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.fillStyle = "#1B1B2F";
  c.beginPath();
  c.ellipse(0, -1, 10, 7, 0, Math.PI, 0);
  c.fill();
  c.fillRect(-10, -1, 20, 4);
  // wings
  c.fillRect(-19, -4, 9, 2.5);
  c.fillRect(10, -4, 9, 2.5);
  c.beginPath();
  c.ellipse(-19, -2.8, 2.4, 3.2, 0, 0, 7);
  c.ellipse(19, -2.8, 2.4, 3.2, 0, 0, 7);
  c.fill();
  // gold band + jewel
  c.fillStyle = "#E2B14A";
  c.fillRect(-10, 0.5, 20, 1.6);
  c.fillStyle = "#EA0000";
  c.beginPath();
  c.arc(0, -4, 1.8, 0, 7);
  c.fill();
  c.restore();
}

/** Draw the card-only hat on an avatar (called after the normal accessories). */
export function drawVipAc(c: Ctx, ac: string, x: number, eyeY: number, k = 0.34): void {
  if (Number(ac.split(",")[0]) === VIP_HAT) drawVipHat(c, x, eyeY - 40 * k, k * 4.4);
}
