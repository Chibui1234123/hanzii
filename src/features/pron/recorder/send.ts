/** "Gửi giáo viên": share the take (phone share sheet) or save the file to send by Zalo. */
import type { Word } from "@/types/lesson";
import { dstr } from "@/lib/helpers";

export type SendResult = "shared" | "saved" | "aborted" | "failed";

export async function sendTake(blob: Blob, w: Word): Promise<SendResult> {
  const ext = /mp4|aac/.test(blob.type) ? "m4a" : /ogg/.test(blob.type) ? "ogg" : "webm";
  const name = `NowHanzi-${w[0]}-${dstr()}.${ext}`;
  try {
    const f = new File([blob], name, { type: blob.type || "audio/webm" });
    if (navigator.canShare && navigator.canShare({ files: [f] })) {
      await navigator.share({
        files: [f],
        title: "Nhờ giáo viên sửa phát âm",
        text: `Em đọc từ ${w[0]} (${w[1]}). Thầy cô sửa giúp em với ạ.`,
      });
      return "shared";
    }
  } catch (e) {
    if (e && (e as DOMException).name === "AbortError") return "aborted";
  }
  try {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    return "saved";
  } catch {
    return "failed";
  }
}
