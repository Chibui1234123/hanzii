/**
 * One recording ("take"): microphone, level meter, optional speech recognition,
 * auto-stop after a length that fits the word. Only one take runs app-wide.
 */
import type { Word } from "@/types/lesson";
import { startHeard, type SpeechRecog } from "./speech";

export interface TakeHooks {
  meter: () => HTMLElement | null;
  msg: (m: string) => void;
  heard: (t: string) => void;
  /** true while recording; false when stopped */
  rec: (on: boolean) => void;
  /** finished with sound; `late` = wait a little for recognition to settle */
  done: (blob: Blob, late: boolean) => void;
}

/** pron.js `pronRecActive` — stop function of the running take. */
let active: ((silent?: boolean) => void) | null = null;

export const takeRunning = () => !!active;
export const stopTake = (silent?: boolean) => active?.(silent);

function micError(e: unknown): string {
  return e && (e as DOMException).name === "NotAllowedError"
    ? "Bạn chưa cho phép dùng micro. Bấm vào biểu tượng ổ khoá trên thanh địa chỉ để bật micro rồi thử lại."
    : "Không mở được micro trên thiết bị này.";
}

export async function startTake(w: Word, h: TakeHooks): Promise<void> {
  if (!navigator.mediaDevices || !window.MediaRecorder) return h.msg("Trình duyệt này chưa hỗ trợ ghi âm. Hãy thử Chrome hoặc Safari mới.");
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  } catch (e) {
    return h.msg(micError(e));
  }
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  let mr: MediaRecorder;
  try {
    mr = new MediaRecorder(stream);
  } catch {
    stream.getTracks().forEach((t) => t.stop());
    return h.msg("Không ghi âm được trên trình duyệt này.");
  }
  const chunks: Blob[] = [];
  mr.ondataavailable = (e) => {
    if (e.data && e.data.size) chunks.push(e.data);
  };
  let ac: AudioContext | null = null;
  let an: AnalyserNode | null = null;
  try {
    const AC = window.AudioContext || (window as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AC) {
      ac = new AC();
      an = ac.createAnalyser();
      an.fftSize = 512;
      ac.createMediaStreamSource(stream).connect(an);
    }
  } catch {
    /* no meter */
  }
  const buf = an ? new Uint8Array(an.fftSize) : null;
  let raf = 0;
  const loop = () => {
    const el = h.meter();
    if (an && buf && el) {
      an.getByteTimeDomainData(buf);
      let m = 0;
      for (const v of buf) m = Math.max(m, Math.abs(v - 128));
      el.style.width = Math.min(100, (m / 90) * 100) + "%";
    }
    raf = requestAnimationFrame(loop);
  };
  const sr: SpeechRecog | null = startHeard(h.heard);
  const syl = w[1].trim().split(/[\s']+/).length || 1;
  const timer = setTimeout(() => stop(), Math.min(6000, 1800 + syl * 900));
  let stopped = false;
  let cancelled = false;
  function stop(silent?: boolean) {
    if (stopped) return;
    stopped = true;
    clearTimeout(timer);
    cancelAnimationFrame(raf);
    active = null;
    for (const f of [() => mr.state !== "inactive" && mr.stop(), () => sr?.stop(), () => ac?.close()]) {
      try {
        f();
      } catch {
        /* already stopped */
      }
    }
    stream.getTracks().forEach((t) => t.stop());
    h.rec(false);
    if (silent) cancelled = true;
  }
  mr.onstop = () => {
    if (cancelled) return;
    if (!chunks.length) return h.msg("Chưa ghi được tiếng. Thử lại và đọc gần micro hơn.");
    h.done(new Blob(chunks, { type: mr.mimeType || "audio/webm" }), !!sr);
  };
  active = stop;
  mr.start();
  loop();
  h.rec(true);
  h.msg("Đang ghi… đọc to: " + w[0] + " (" + w[1] + ")");
}
