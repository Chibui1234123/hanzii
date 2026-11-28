/** Thử thách session state, result and context types (spec §7.4). */
import { type MutableRefObject } from "react";
import { type DuoEx, type DuoSessionData } from "../engine";

export type DuoInit = DuoSessionData;

export interface DuoState extends DuoInit {
  queue: DuoEx[];
  total: number;
  done: number;
  wrong: number;
  combo: number;
  best: number;
  retried: Set<DuoEx>;
  t0: number;
  listenOk: number;
  cur: DuoEx | null;
  answered: boolean;
  /** increments every advance — remounts the exercise body (clears picks on retries) */
  turn: number;
}

export interface Result {
  ok: boolean;
  right?: string | null;
  extra?: string;
  praise: string;
}

export interface Refs {
  check: HTMLButtonElement | null;
  opts: (HTMLButtonElement | null)[];
  fx: HTMLElement | null;
  main: HTMLElement | null;
  bar: HTMLElement | null;
}

export interface Ctx {
  refs: MutableRefObject<Refs>;
  S: DuoState;
  resolve: (ok: boolean, right?: string | null, extra?: string) => void;
  advance: (cont?: boolean) => void;
  bumpListen: () => void;
  footEl: HTMLElement | null;
  res: Result | null;
}
