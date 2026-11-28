/**
 * One shared <audio> element for every recording (spec §19). iPhone blocks
 * sound that is not started by a tap, so the first tap anywhere plays a short
 * silent mp3 on this element to unlock it for later automatic reading.
 */
import { asset } from "@/lib/utils";

const el: HTMLAudioElement | null = typeof Audio !== "undefined" ? new Audio() : null;
let unlocked = false;
let done: (() => void) | null = null;

function finish(): void {
  const f = done;
  done = null;
  f?.();
}

if (el) {
  el.preload = "auto";
  el.addEventListener("ended", finish);
  el.addEventListener("error", finish);
}

function unlock(): void {
  if (!el || unlocked) return;
  unlocked = true;
  el.src = asset("assets/im-lang-mo-khoa-am-thanh.mp3");
  el.play().catch(() => {
    unlocked = false;
  });
}

if (typeof window !== "undefined") {
  window.addEventListener("pointerdown", unlock, { once: false, passive: true });
  window.addEventListener("keydown", unlock, { once: false });
}

/** Stop whatever is playing (the pending onend is dropped). */
export function stopAudio(): void {
  done = null;
  if (el && !el.paused) el.pause();
}

/** Play a recording; `onend` fires when it ends or fails. Returns false if it could not start. */
export async function playUrl(url: string, rate: number, onend?: () => void): Promise<boolean> {
  if (!el) return false;
  stopAudio();
  el.src = url;
  el.playbackRate = rate < 0.7 ? 0.75 : 1;
  done = onend || null;
  try {
    await el.play();
    return true;
  } catch {
    done = null;
    return false;
  }
}
