/**
 * Recorded voice packs (spec §19, §25 G):
 *   audio/index.json = { v, rate, packs: ["p0.json", …], map: { "你": 0, … } }
 *   audio/pN.json    = { "你": "data:audio/mpeg;base64,…", … }
 * Missing files are fine: lookups return null and the browser voice is used.
 */
import { asset } from "@/lib/utils";

interface PackIndex {
  v: number;
  rate?: number;
  packs: string[];
  map: Record<string, number>;
}

let index: PackIndex | null = null;
/** punctuation-free key → real key (same fallback as campus v79 `nhaKey2`) */
let alt: Record<string, string> = {};
let indexP: Promise<PackIndex | null> | null = null;
let reloaded = false;
const packs = new Map<number, Record<string, string>>();
const loading = new Map<number, Promise<Record<string, string> | null>>();

async function getJson<T>(path: string, cache: RequestCache = "default"): Promise<T | null> {
  try {
    const r = await fetch(asset(path), { cache });
    if (!r.ok || !(r.headers.get("content-type") || "").includes("json")) return null;
    return (await r.json()) as T;
  } catch {
    return null;
  }
}

export function loadIndex(force = false): Promise<PackIndex | null> {
  if (!indexP || force)
    indexP = getJson<PackIndex>("audio/index.json", force ? "reload" : "default").then((x) => {
      index = x;
      alt = {};
      if (x) Object.keys(x.map).forEach((k) => (alt[key2(k)] = k));
      return x;
    });
  return indexP;
}

function loadPack(n: number): Promise<Record<string, string> | null> {
  if (packs.has(n)) return Promise.resolve(packs.get(n)!);
  if (!loading.has(n)) {
    const file = index?.packs[n];
    const p = file
      ? getJson<Record<string, string>>("audio/" + file, "force-cache").then((d) => {
          if (d) packs.set(n, d);
          loading.delete(n);
          return d;
        })
      : Promise.resolve(null);
    loading.set(n, p);
  }
  return loading.get(n)!;
}

/** v79 keys: text without spaces; fallback without punctuation either. */
const key1 = (t: string) => String(t || "").replace(/\s+/g, "");
const key2 = (t: string) => key1(t).replace(/[，。！？、,.!?…“”"'：:；;—\-（）()~～]/g, "");
const norm = (t: string): string => {
  const k = key1(t);
  return index && index.map[k] == null ? alt[key2(t)] ?? k : k;
};

/** Recording for `t` if already loaded (no network). */
export function recordingNow(t: string): string | null {
  const n = index?.map[norm(t)];
  return n == null ? null : packs.get(n)?.[norm(t)] || null;
}

/** Recording for `t`, loading its pack if needed; null if none. */
export async function recording(t: string): Promise<string | null> {
  const idx = await loadIndex();
  if (!idx) return null;
  const key = norm(t);
  const n = idx.map[key];
  if (n == null) return null;
  const pack = await loadPack(n);
  const url = pack?.[key];
  if (url) return url;
  // Old index that no longer matches the packs → reload the index once.
  if (pack && !reloaded) {
    reloaded = true;
    await loadIndex(true);
    return recording(key);
  }
  return null;
}

/** Preload the packs that hold these texts (lesson, game pool…). */
export async function preloadTexts(texts: string[]): Promise<void> {
  const idx = await loadIndex();
  if (!idx) return;
  const ns = new Set<number>();
  texts.forEach((t) => {
    const n = idx.map[norm(t)];
    if (n != null) ns.add(n);
  });
  await Promise.all([...ns].map(loadPack));
}
