/** Browser speech helpers for the recorder: zh-CN recognition and "wait until TTS is quiet". */

interface SrEventLike {
  results: ArrayLike<{ 0: { transcript: string } }>;
}
export interface SpeechRecog {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: SrEventLike) => void) | null;
  onerror: (() => void) | null;
  start(): void;
  stop(): void;
}
type SrCtor = new () => SpeechRecog;

/** Start zh-CN recognition (if the browser has it); text so far goes to onText. */
export function startHeard(onText: (t: string) => void): SpeechRecog | null {
  const SR =
    (window as { SpeechRecognition?: SrCtor }).SpeechRecognition ||
    (window as { webkitSpeechRecognition?: SrCtor }).webkitSpeechRecognition;
  if (!SR) return null;
  try {
    const sr = new SR();
    sr.lang = "zh-CN";
    sr.interimResults = true;
    sr.maxAlternatives = 1;
    sr.onresult = (e) => onText(Array.from(e.results).map((x) => x[0].transcript).join(""));
    sr.onerror = () => {};
    sr.start();
    return sr;
  } catch {
    return null;
  }
}

/** Call cb once the model voice has finished (max 4 s). */
export function waitSpeech(cb: () => void): void {
  const t0 = performance.now();
  const tick = () => {
    if (!("speechSynthesis" in window) || (!speechSynthesis.speaking && performance.now() - t0 > 350) || performance.now() - t0 > 4000) cb();
    else setTimeout(tick, 120);
  };
  setTimeout(tick, 200);
}

/** Does what the machine heard match the word (Chinese characters only)? */
export function heardMatches(heard: string, word: string): { want: string; ok: boolean } {
  const want = word.replace(/[^一-鿿]/g, "");
  const got = heard.replace(/[^一-鿿]/g, "");
  return { want, ok: !!got && (got === want || got.includes(want)) };
}
