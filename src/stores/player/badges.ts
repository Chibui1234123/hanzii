/** The 15 badges (spec §14.5). Each badge gives +10 points once. */
import { streak, type Stats } from "./stats";

export interface Badge {
  id: string;
  e: string;
  t: string;
  d: string;
  /** [current, needed] */
  v: (S: Stats, ctx: BadgeCtx) => [number, number];
}

export interface BadgeCtx {
  points: number;
  words: number;
}

export const BADGES: Badge[] = [
  { id: "first", e: "🎒", t: "Bước chân đầu tiên", d: "Vào trung tâm lần đầu", v: (S) => [S.days.length, 1] },
  { id: "streak3", e: "🔥", t: "Chăm chỉ 3 ngày", d: "Vào học 3 ngày liên tiếp", v: (S) => [streak(S), 3] },
  { id: "streak7", e: "🏅", t: "Kiên trì 7 ngày", d: "Vào học 7 ngày liên tiếp", v: (S) => [streak(S), 7] },
  { id: "words50", e: "📚", t: "50 từ đầu tiên", d: "Mở khoá 50 từ vựng", v: (_S, c) => [c.words, 50] },
  { id: "quiz", e: "💯", t: "Điểm tuyệt đối", d: "Kiểm tra nhanh đúng 5/5", v: (S) => [S.quizPerfect, 1] },
  { id: "ai10", e: "🙋", t: "Ham học hỏi", d: "Trả lời đúng 10 câu đố của Thầy Vương", v: (S) => [S.ai, 10] },
  { id: "read5", e: "📖", t: "Mọt sách", d: "Đọc sách trong thư viện 5 ngày", v: (S) => [S.read.length, 5] },
  { id: "classes", e: "🏫", t: "Khám phá 3 lớp", d: "Vào đủ 3 lớp Nhập môn 1, Nhập môn 2, Cơ sở", v: (S) => [S.classes.length, 3] },
  { id: "greet", e: "👋", t: "Thân thiện", d: "Chào mọi người 10 lần", v: (S) => [S.greet, 10] },
  { id: "match", e: "🧩", t: "Vua nối từ", d: "Hoàn thành Nối từ 5 lần", v: (S) => [S.wins.match, 5] },
  { id: "build", e: "✍️", t: "Bậc thầy ghép chữ", d: "Ghép đúng 5/5 chữ", v: (S) => [S.perfect.build ? 1 : 0, 1] },
  { id: "order", e: "🧱", t: "Câu chuẩn từng chữ", d: "Xếp đúng 5/5 câu", v: (S) => [S.perfect.order ? 1 : 0, 1] },
  { id: "tone", e: "👂", t: "Đôi tai vàng", d: "Nghe đúng 6/6 thanh điệu", v: (S) => [S.perfect.tone ? 1 : 0, 1] },
  { id: "p100", e: "⭐", t: "100 điểm", d: "Tích được 100 điểm", v: (_S, c) => [c.points, 100] },
  { id: "p500", e: "🏆", t: "500 điểm", d: "Tích được 500 điểm", v: (_S, c) => [c.points, 500] },
];

/** Badges newly earned (not yet in `S.badges`). */
export function newBadges(S: Stats, ctx: BadgeCtx): Badge[] {
  return BADGES.filter((b) => {
    if (S.badges[b.id]) return false;
    const [c, n] = b.v(S, ctx);
    return c >= n;
  });
}
