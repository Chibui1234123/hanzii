/** Mission chat message model, step API and the SpeechRecognition surface. */
import type { Word } from "@/types/lesson";
import type { MsLine as MsLineData } from "../data";

/* ---------- chat message model ---------- */

export type Msg =
  | { id: number; k: "b"; who: "npc" | "me"; L: MsLineData; hid?: boolean }
  | { id: number; k: "n"; t: string; cls?: string }
  | { id: number; k: "chip"; w: Word };

export interface Api {
  next(): void;
  go(t: number): void;
  later(fn: () => void, t: number): void;
  clearAct(): void;
  bubble(who: "npc" | "me", L: MsLineData, o?: { mute?: boolean; hidden?: boolean }): number;
  reveal(id: number): void;
  note(t: string, cls?: string): void;
  chip(w: Word): void;
  miss(): void;
  listenHit(): void;
  listenOk(): void;
  spoke(): void;
  tapped(): void;
}

/** Minimal SpeechRecognition surface (webkit-prefixed in some browsers). */
export interface RecogLike {
  lang: string;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start(): void;
}
export type RecogCtor = new () => RecogLike;
export const speechRecog = (): RecogCtor | undefined => {
  const w = window as unknown as { SpeechRecognition?: RecogCtor; webkitSpeechRecognition?: RecogCtor };
  return w.SpeechRecognition || w.webkitSpeechRecognition;
};
