/** Buttons and "máy nghe ra" line shown after a take. */
import { heardMatches } from "./speech";

const BTN = "rounded-xl border-2 border-[#E4E5F0] px-4 py-2 text-[13px] font-bold text-[#3D3E5C] hover:border-[#050349]";

export function TakeResult({ word, heard, onCompare, onMine, onSend }: { word: string; heard: string; onCompare: () => void; onMine: () => void; onSend: () => void }) {
  const { want, ok } = heardMatches(heard, word);
  return (
    <div>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" onClick={onCompare} className="rounded-xl bg-[#050349] px-4 py-2 text-[13px] font-bold text-white">
          ▶ Nghe so sánh
        </button>
        <button type="button" onClick={onMine} className={BTN}>
          🔁 Giọng mình
        </button>
        <button type="button" onClick={onSend} className={BTN}>
          📤 Gửi giáo viên
        </button>
      </div>
      {heard ? (
        <>
          <p className={`mt-2 text-[13px] font-semibold ${ok ? "text-[#2E7D4F]" : "text-[#C8102E]"}`}>
            {ok ? `✓ Máy nghe ra: ${heard}. Khớp với từ mẫu.` : `Máy nghe ra: ${heard || "(không rõ)"}. Chưa khớp ${want}, thử đọc lại chậm và rõ hơn.`}
          </p>
          <small className="mt-1 block text-[11px] text-[#8A8FA8]">
            Máy nghe chỉ để gợi ý và có thể nhầm. Giáo viên mới sửa được chính xác thanh điệu và khẩu hình.
          </small>
        </>
      ) : null}
    </div>
  );
}
