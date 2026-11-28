/** Thử thách shortcuts (spec §7.4): 1–9 pick an answer, Enter = Kiểm tra / Tiếp tục. */
import { useEffect, type MutableRefObject } from "react";
import type { DuoState, Refs } from "./types";

export function useDuoKeys(sRef: MutableRefObject<DuoState>, refs: MutableRefObject<Refs>): void {
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === "Enter") {
        const f = refs.current.check;
        if (f && !f.disabled) {
          ev.preventDefault();
          f.click();
        }
        return;
      }
      if (sRef.current.answered || !/^[1-9]$/.test(ev.key)) return;
      const o = refs.current.opts[+ev.key - 1];
      if (o) {
        ev.preventDefault();
        o.click();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [sRef, refs]);
}
