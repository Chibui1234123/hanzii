/**
 * Points counted on the server (006_points.sql, plan 22.2). Every award the
 * app gives locally is also sent to `award(key, base, mul)`; the server decides.
 * - Queue `nh:awq` survives reloads and offline time; sent in order.
 * - When the queue is empty, the account's total is read from `hv` and the
 *   app shows that number (hook "pointsTotal"), so all devices agree.
 * - Before 006 runs (no `award` function / rules table): "legacy" mode, the
 *   queue is dropped and the app keeps publishing points itself.
 */
import { getSupabase } from "../supabase";
import { currentUser } from "../auth/store";
import { emitHook, onHook } from "../hooks";

export interface QItem {
  k: string;
  b: number;
  m: number;
}

const Q = "nh:awq";
let mode: "unknown" | "on" | "off" = "unknown";
let sending = false;
let retry: ReturnType<typeof setTimeout> | null = null;

export const loadQ = (): QItem[] => {
  try {
    return JSON.parse(localStorage.getItem(Q) || "[]") as QItem[];
  } catch {
    return [];
  }
};
const saveQ = (q: QItem[]) => (q.length ? localStorage.setItem(Q, JSON.stringify(q.slice(-300))) : localStorage.removeItem(Q));

/** True once the server counts points (006 is in place). */
export const serverPoints = () => mode === "on";
/** Tests: reset module state. */
export const _reset = () => {
  mode = "unknown";
  sending = false;
};

export async function detectServerPoints(): Promise<boolean> {
  const db = getSupabase();
  if (!db || !currentUser()) return false;
  const { error } = await db.from("award_rules").select("pattern").limit(1);
  mode = error ? "off" : "on";
  return mode === "on";
}

/** Add an award to the queue and send it. */
export function queueAward(key: string, base: number, mul: number): void {
  if (!key || base <= 0 || mode === "off") return;
  const q = loadQ();
  if (q.some((x) => x.k === key)) return;
  q.push({ k: key, b: base, m: mul === 2 ? 2 : 1 });
  saveQ(q);
  void flushAwards();
}

function later(ms: number): void {
  if (retry) return;
  retry = setTimeout(() => {
    retry = null;
    void flushAwards();
  }, ms);
}

/** Send the queue; afterwards show the server total. */
export async function flushAwards(): Promise<void> {
  const db = getSupabase();
  const user = currentUser();
  if (sending || !db || !user) return;
  sending = true;
  try {
    if (mode === "unknown") await detectServerPoints();
    if (mode !== "on") return saveQ([]);
    let sent = 0;
    for (let q = loadQ(); q.length; q = loadQ()) {
      const it = q[0];
      const { data, error } = await db.rpc("award", { p_key: it.k, p_base: it.b, p_mul: it.m });
      if (error) return later(10000); // offline / server error: keep the queue
      const r = data as { ok: boolean; err?: string };
      if (r.err === "rate") return later(30000);
      if (r.err === "login") return;
      saveQ(loadQ().filter((x) => x.k !== it.k)); // paid, duplicate or refused: done
      sent++;
    }
    if (!sent) return;
    const { data } = await db.from("hv").select("total_points").eq("id", user.id).maybeSingle();
    const total = (data as { total_points?: number } | null)?.total_points;
    if (typeof total === "number" && !loadQ().length) emitHook("pointsTotal", total);
  } finally {
    sending = false;
  }
}

onHook("pointsAward", (k, b, m) => queueAward(String(k), Number(b), Number(m)));
if (typeof window !== "undefined") window.addEventListener("online", () => void flushAwards());
