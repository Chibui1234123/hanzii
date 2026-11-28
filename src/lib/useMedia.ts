/** True while a CSS media query matches (updates on resize / rotation). */
import { useEffect, useState } from "react";

export function useMedia(query: string): boolean {
  const get = () => typeof window !== "undefined" && window.matchMedia(query).matches;
  const [on, setOn] = useState(get);
  useEffect(() => {
    const m = window.matchMedia(query);
    const fn = () => setOn(m.matches);
    fn();
    m.addEventListener("change", fn);
    // some browsers skip "change" on rotation / emulated resizes: re-check on resize too
    window.addEventListener("resize", fn);
    return () => {
      m.removeEventListener("change", fn);
      window.removeEventListener("resize", fn);
    };
  }, [query]);
  return on;
}
