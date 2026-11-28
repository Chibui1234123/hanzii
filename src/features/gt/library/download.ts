import { usePlayer } from "@/stores/player";
import { toast } from "@/stores/ui";

/** lib.js `libDownload`: fetch + save PDF, award points once per file. */
export async function libDownload(path: string, fn: string, title: string): Promise<void> {
  try {
    toast("Đang chuẩn bị file…");
    const res = await fetch(path);
    if (!res.ok) throw 0;
    const blob = await res.blob();
    if (!blob.size || !(await blob.slice(0, 5).text()).startsWith("%PDF")) throw 0;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = fn;
    a.click();
    toast("Đã tải: " + title);
    usePlayer.getState().award(`dl:${fn}`, 2, "tải tài liệu thư viện");
  } catch {
    toast("Chưa tải được file. Thử lại sau nhé.");
  }
}
