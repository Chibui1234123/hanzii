/** Generic helpers ported verbatim from the vanilla codebase. */
import { nowDate } from "./clock";
import { isoWeek } from "./time";

/** Seeded PRNG (map.js): deterministic Park–Miller. */
export function rand(seed: number): () => number {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** Seeded PRNG for shared question sets (cdq/td): mulberry-style. */
export function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(a: T[]): T[] {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Strip accents (Vietnamese search, ui.js `plain`). */
export function plain(t: string): string {
  return String(t)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase();
}

/** Escape for HTML interpolation (community.js `escH`). Prefer JSX over this. */
export function escH(s: string): string {
  return String(s).replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );
}

/** YYYY-MM-DD (curriculum.js `dstr`). */
export function dstr(d = nowDate()): string {
  return (
    d.getFullYear() +
    "-" +
    String(d.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(d.getDate()).padStart(2, "0")
  );
}

/** Whole days between two YYYY-MM-DD strings. */
export function daysBetween(a: string, b: string): number {
  const [y1, m1, d1] = a.split("-").map(Number);
  const [y2, m2, d2] = b.split("-").map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
}

/** ISO week id used by weekly league (community.js `wkId`). */
export function wkId(d = nowDate()): string {
  return isoWeek(d.getTime());
}

export const vnd = (n: number | string): string => Number(n).toLocaleString("vi-VN") + "đ";
export const dmy = (t: number | string): string => new Date(t).toLocaleDateString("vi-VN");

export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
