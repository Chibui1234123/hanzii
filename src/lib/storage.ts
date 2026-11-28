/** Safe localStorage wrapper (ported from core.js `ls`) with change listeners for progress sync. */
type Listener = (key: string) => void;
const listeners = new Set<Listener>();

/** Called after every write/remove (used by services/sync to upload progress). */
export function onStorageChange(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

const changed = (k: string) =>
  listeners.forEach((f) => {
    try {
      f(k);
    } catch {
      /* noop */
    }
  });

export const ls = {
  get(k: string): string | null {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set(k: string, v: string): void {
    try {
      if (localStorage.getItem(k) === v) return;
      localStorage.setItem(k, v);
      changed(k);
    } catch {
      /* private mode */
    }
  },
  remove(k: string): void {
    try {
      if (localStorage.getItem(k) == null) return;
      localStorage.removeItem(k);
      changed(k);
    } catch {
      /* noop */
    }
  },
  getJSON<T>(k: string, fallback: T): T {
    try {
      const v = localStorage.getItem(k);
      return v == null ? fallback : (JSON.parse(v) as T);
    } catch {
      return fallback;
    }
  },
  setJSON(k: string, v: unknown): void {
    ls.set(k, JSON.stringify(v));
  },
};
