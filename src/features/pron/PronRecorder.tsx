/**
 * "Luyện nói: ghi âm và so sánh" — pron.js `pronRecorder()` as a React component:
 * record a take (recorder/take), compare with the model voice, send to a teacher.
 * `resetKey` bumps on every pick (recr.reset); `onModel` plays the model audio.
 */
import { useEffect, useRef, useState } from "react";
import type { Word } from "@/types/lesson";
import { usePlayer } from "@/stores/player";
import { C } from "@/config/campus";
import { dstr } from "@/lib/helpers";
import { startTake, stopTake, takeRunning } from "./recorder/take";
import { sendTake } from "./recorder/send";
import { waitSpeech } from "./recorder/speech";
import { TakeResult } from "./recorder/TakeResult";

export function PronRecorder({ word, resetKey, onModel }: { word: Word | null; resetKey: number; onModel: () => void }) {
  const award = usePlayer((s) => s.award);
  const [msg, setMsg] = useState("");
  const [heard, setHeard] = useState("");
  const [done, setDone] = useState(false);
  const [recOn, setRecOn] = useState(false);
  const [once, setOnce] = useState(false); // "Ghi âm giọng bạn" → "Ghi âm lại"
  const [zalo, setZalo] = useState(false);
  const lvlRef = useRef<HTMLElement | null>(null);
  const blobRef = useRef<Blob | null>(null);
  const urlRef = useRef("");
  const wordRef = useRef<Word | null>(word);
  wordRef.current = word;

  /** pron.js `clear()` — revoke object URL, drop result + message. */
  const clear = () => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = "";
    blobRef.current = null;
    setHeard("");
    setDone(false);
    setMsg("");
    setZalo(false);
  };

  // new word / re-pick: stop an active take, then clear
  useEffect(() => {
    stopTake(true);
    clear();
  }, [word, resetKey]);
  // dialog closed: abort the take
  useEffect(() => () => stopTake(true), []);

  const playMine = () => {
    if (!urlRef.current) return;
    new Audio(urlRef.current).play().catch(() => setMsg("Trình duyệt không phát được bản ghi này."));
  };

  const compare = () => {
    if (!wordRef.current || !urlRef.current) return;
    setMsg("Giọng mẫu…");
    onModel();
    waitSpeech(() => {
      setMsg("Giọng của bạn…");
      playMine();
      setTimeout(() => setMsg((m) => (m === "Giọng của bạn…" ? "" : m)), 2500);
    });
  };

  const send = async () => {
    const blob = blobRef.current;
    const w = wordRef.current;
    if (!blob || !w) return;
    const r = await sendTake(blob, w);
    if (r === "shared" || r === "saved") award(`send:${w[0]}:${dstr()}`, 5, "gửi bài đọc cho giáo viên");
    if (r === "saved") {
      setMsg("Đã lưu file ghi âm. Mở Zalo và gửi file này cho giáo viên nhé.");
      if (C.zalo) setZalo(true);
    }
    if (r === "failed") setMsg("Thiết bị này chưa gửi được file. Bạn có thể ghi âm trực tiếp trong Zalo và gửi cho giáo viên.");
  };

  const recClick = () => {
    if (takeRunning()) return stopTake();
    const w = wordRef.current;
    if (!w) return;
    clear();
    void startTake(w, {
      meter: () => lvlRef.current,
      msg: setMsg,
      heard: setHeard,
      rec: (on) => {
        setRecOn(on);
        if (!on) setOnce(true);
      },
      done: (blob, late) => {
        blobRef.current = blob;
        urlRef.current = URL.createObjectURL(blob);
        setTimeout(() => {
          setMsg("");
          setDone(true);
          award(`say:${w[0]}:${dstr()}`, 3, "luyện nói " + w[0]);
        }, late ? 500 : 0);
      },
    });
  };

  return (
    <div className="mt-3 rounded-2xl border-2 border-[#E4E5F0] p-3">
      <div className="flex flex-col gap-0.5">
        <b className="text-[14px] font-bold text-[#050349]">Luyện nói: ghi âm và so sánh</b>
        <span className="text-[12px] text-[#5B5A7A]">Đọc to từ đang chọn, rồi nghe lại cạnh giọng mẫu.</span>
      </div>
      <button
        type="button"
        onClick={recClick}
        className={`mt-2.5 rounded-xl px-4 py-2 text-[13px] font-bold text-white transition ${recOn ? "bg-[#050349]" : "bg-[#EA0000] hover:bg-[#C80000]"}`}
      >
        {recOn ? "⏹ Dừng" : once ? "🎙 Ghi âm lại" : "🎙 Ghi âm giọng bạn"}
      </button>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#EFF1F8]" hidden={!recOn} aria-hidden="true">
        <i ref={lvlRef} className="block h-full w-0 bg-[#EA0000] transition-[width] duration-75" />
      </div>
      <p role="status" className="mt-2 min-h-0 text-[13px] font-medium text-[#5B5A7A] empty:hidden">
        {msg}
      </p>
      {done && <TakeResult word={word?.[0] || ""} heard={heard} onCompare={compare} onMine={playMine} onSend={send} />}
      {zalo && C.zalo ? (
        <a href={C.zalo} target="_blank" rel="noopener" className="mt-2 inline-block rounded-xl bg-[#050349] px-4 py-2 text-[13px] font-bold text-white">
          Mở Zalo
        </a>
      ) : null}
    </div>
  );
}
