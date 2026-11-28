/**
 * Chinese voice (spec §19): recorded human voice first, browser voice if no
 * recording exists. `speakSeq` reads a list one after another: next item
 * waits for the previous one + 0,6 s; any new `speak` stops the chain; a
 * 10 s safety timer moves on if an item hangs.
 */
import { ttsSpeak, stopTts, findVoice } from "./browser";
import { playUrl, stopAudio } from "./player";
import { recording, recordingNow, preloadTexts, loadIndex } from "./packs";

export { findVoice, preloadTexts, loadIndex };

let seqId = 0;

function speakOne(t: string, rate: number, onend?: () => void): void {
  stopTts();
  const now = recordingNow(t);
  const fallback = () => ttsSpeak(t, rate, onend);
  if (now) {
    void playUrl(now, rate, onend).then((ok) => ok || fallback());
    return;
  }
  void recording(t).then((url) => {
    if (!url) return fallback();
    void playUrl(url, rate, onend).then((ok) => ok || fallback());
  });
}

/** Read one text aloud (stops any chain in progress). */
export function speak(t: string, rate = 0.8, onend?: () => void): void {
  seqId++;
  stopAudio();
  speakOne(t, rate, onend);
}

/** Read texts in order; `onItem(i)` fires as each one starts. Returns a stop function. */
export function speakSeq(texts: string[], opts: { rate?: number; onItem?: (i: number) => void; onDone?: () => void } = {}): () => void {
  const id = ++seqId;
  stopAudio();
  const step = (i: number) => {
    if (id !== seqId) return;
    if (i >= texts.length) return opts.onDone?.();
    opts.onItem?.(i);
    let moved = false;
    const next = () => {
      if (moved) return;
      moved = true;
      clearTimeout(safety);
      setTimeout(() => step(i + 1), 600);
    };
    const safety = setTimeout(next, 10000);
    speakOne(texts[i], opts.rate ?? 0.8, next);
  };
  step(0);
  return () => {
    if (id === seqId) seqId++;
    stopAudio();
    stopTts();
  };
}

/** 8 s after entering: load the index in the background. */
if (typeof window !== "undefined") setTimeout(() => void loadIndex(), 8000);
