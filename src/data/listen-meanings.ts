/**
 * Vietnamese meaning of a Chinese word or phrase, shown under each choice in the
 * listening exercises (29/11). Looks in the lessons' vocabulary and dialogue
 * lines first; the table below covers the short practice phrases that are not
 * words of their own (rule / grammar examples such as 很渴, 一杯水, 你好吗？).
 */
import { GT_LESSONS } from "./gt-data";

const EXTRA: Record<string, string> = {
  你好: "xin chào",
  很好: "rất tốt, rất khoẻ",
  我也很好: "tôi cũng rất khoẻ",
  不见: "không gặp (trong 好久不见)",
  很渴: "rất khát",
  很冷: "rất lạnh",
  不饿: "không đói",
  不累: "không mệt",
  中国人: "người Trung Quốc",
  一杯水: "một cốc nước",
  一瓶水: "một chai nước",
  一本书: "một quyển sách",
  一个人: "một người",
  一块钱: "một tệ (một đồng)",
  两个人: "hai người",
  两块钱: "hai tệ (hai đồng)",
  十一: "mười một (11)",
  十二: "mười hai (12)",
  二十: "hai mươi (20)",
  二十八: "hai mươi tám (28)",
  九十九: "chín mươi chín (99)",
  一百: "một trăm (100)",
  在哪儿: "ở đâu?",
  在那儿: "ở đằng kia",
  // grammar examples (lessons 1–30)
  您好: "chào ông / bà (lịch sự)",
  大家好: "chào mọi người",
  早上好: "chào buổi sáng",
  晚上好: "chào buổi tối",
  你好吗: "bạn khoẻ không?",
  你忙吗: "bạn có bận không?",
  老师忙吗: "thầy / cô có bận không?",
  我也很忙: "tôi cũng rất bận",
  我很忙: "tôi rất bận",
  他非常饿: "anh ấy rất đói",
  她不太冷: "cô ấy không lạnh lắm",
  我不累: "tôi không mệt",
  我们都很好: "chúng tôi đều khoẻ",
  他们都很忙: "họ đều rất bận",
  我们也都很好: "chúng tôi cũng đều khoẻ",
  我爸爸: "bố tôi",
  你妈妈: "mẹ bạn",
  他爱人: "vợ của anh ấy",
  你叫什么名字: "bạn tên là gì?",
  你买什么: "bạn mua gì?",
  我是越南人: "tôi là người Việt Nam",
  她不是中国人: "cô ấy không phải người Trung Quốc",
  我喜欢喝茶: "tôi thích uống trà",
  他不喜欢吃米饭: "anh ấy không thích ăn cơm",
  你喜欢吃什么: "bạn thích ăn gì?",
  一杯咖啡: "một cốc cà phê",
  两本书: "hai quyển sách",
  三个包子: "ba cái bánh bao",
  一碗米饭: "một bát cơm",
  一杯茶多少钱: "một cốc trà bao nhiêu tiền?",
  我要一杯茶: "tôi muốn một cốc trà",
  我要喝水: "tôi muốn uống nước",
  我要换钱: "tôi muốn đổi tiền",
  你在哪儿: "bạn đang ở đâu?",
  我在食堂: "tôi đang ở nhà ăn",
  他不在宿舍: "anh ấy không ở ký túc xá",
  就在那儿: "ở ngay đằng kia",
  我的手机: "điện thoại của tôi",
  你的本子: "vở của bạn",
  老师的书: "sách của thầy / cô",
  明天我去超市: "ngày mai tôi đi siêu thị",
  昨天我去医院了: "hôm qua tôi đã đi bệnh viện",
  昨天我没去学校: "hôm qua tôi không đến trường",
  今天我不去: "hôm nay tôi không đi",
};

const norm = (s: string) => s.replace(/[，。！？、\s,.!?]/g, "");

type Lesson = { words?: string[][]; dialog?: { lines?: unknown[][] }[] };
let dict: Map<string, string> | null = null;
let builtFrom = 0;

function build(): Map<string, string> {
  const L = GT_LESSONS as unknown as Record<string, Lesson>;
  const keys = Object.keys(L);
  if (dict && builtFrom === keys.length) return dict;
  const d = new Map<string, string>();
  for (const k of keys) {
    for (const sc of L[k].dialog || []) for (const ln of sc.lines || []) if (typeof ln[2] === "string" && typeof ln[4] === "string") d.set(norm(ln[2]), ln[4]);
    for (const w of L[k].words || []) if (w[0] && w[2]) d.set(norm(w[0]), w[2]);
  }
  for (const [zh, vi] of Object.entries(EXTRA)) if (!d.has(norm(zh))) d.set(norm(zh), vi);
  dict = d;
  builtFrom = keys.length; // lessons can be added later (drafts): rebuild then
  return d;
}

/** Vietnamese meaning, or "" when unknown. */
export function viOf(zh: string): string {
  return build().get(norm(zh)) || "";
}
