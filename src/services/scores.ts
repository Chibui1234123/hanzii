/**
 * Shared score table `hv` (spec §18.6): one row per learner.
 * Schema and security rules: supabase/migrations/*.sql.
 *
 * Writes: the latest row is queued, never dropped. At most one write per 5 s;
 * a failed write is retried after 10 s. Columns added by newer migrations
 * (vip, ab, lw) are stripped automatically if the database does not
 * have them yet, so the app keeps working before the SQL is run.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabase, supaUid } from "./supabase";
import { currentUser } from "./auth/store";
import { emitHook, registerHook } from "./hooks";
import { ls } from "@/lib/storage";
import { serverPoints, detectServerPoints } from "./points";
import type { HvDoc } from "@/features/social/community/types";

const NEW_COLS = ["vip", "ab", "lw"] as const;
/** Written only by the server once it counts points (006_points.sql). */
const SERVER_COLS = ["total_points", "week_points", "week", "lw", "vip", "nickname"] as const;
const MIN_GAP = 5000;
const RETRY = 10000;

let db: SupabaseClient | null = null;
let cache: Map<string, HvDoc> = new Map();
let lastFetch = 0;
let fetching = false;
let lastPush = 0;
let pending: Record<string, unknown> | null = null;
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let legacySchema = false;
let pointsLocked = false; // 42501 seen: the server refuses point columns

/** True once the table has been fetched at least once (even if empty). */
export const scoresReady = () => lastFetch > 0;

function schedule(ms: number): void {
  if (flushTimer) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    void flush();
  }, ms);
}

async function flush(): Promise<void> {
  if (!db || !pending) return;
  const wait = lastPush + MIN_GAP - Date.now();
  if (wait > 0) return schedule(wait);
  const row = pending;
  pending = null;
  lastPush = Date.now();
  const body: Record<string, unknown> = { ...row, id: supaUid(), updated_at: new Date().toISOString() };
  if (legacySchema) NEW_COLS.forEach((c) => delete body[c]);
  const locked = pointsLocked || serverPoints();
  if (locked) SERVER_COLS.forEach((c) => delete body[c]);
  const { error } = locked ? await writeOwnFields(db, body) : await db.from("hv").upsert(body, { onConflict: "id" });
  if (!error) {
    cache.set(String(body.id), body as unknown as HvDoc);
    return;
  }
  // PGRST204 = column not found → database not migrated yet
  if (error.code === "PGRST204" && !legacySchema) legacySchema = true;
  const nowLocked = error.code === "42501" && !pointsLocked; // permission denied on a point column
  if (nowLocked) {
    pointsLocked = true;
    void detectServerPoints(); // 006 ran while this tab was open: start sending awards to the server
  }
  if (!pending) pending = row;
  schedule(error.code === "PGRST204" || nowLocked ? 0 : RETRY);
}

/**
 * Server-counted points (006): the app may only write its own non-point fields,
 * and an upsert would also rewrite `id` (refused). So: update my row; create it
 * only if it does not exist yet.
 */
async function writeOwnFields(c: SupabaseClient, body: Record<string, unknown>): Promise<{ error: { code: string } | null }> {
  const { id, updated_at: _u, ...fields } = body;
  void _u;
  const up = await c.from("hv").update(fields, { count: "exact" }).eq("id", id as string);
  if (up.error || (up.count ?? 0) > 0) return { error: up.error };
  const ins = await c.from("hv").insert({ id, ...fields });
  return { error: ins.error };
}

/** Queue my row for publishing (the newest row always wins). */
export function publishScore(d: Record<string, unknown>): void {
  if (!db) return;
  // QA/test sessions set nh:qa=1 — keep test rows out of the production table
  if (ls.get("nh:qa")) return;
  // only signed-in accounts own a row (RLS: id = auth.uid())
  if (!currentUser()) return;
  pending = d;
  void flush();
}

/** All rows (cached; refetched at most every 30 s). */
export function scoreDocs(): Map<string, HvDoc> {
  const now = Date.now();
  // logged-out visitors may not read the table (005_roles.sql): wait for login
  if (db && currentUser() && !fetching && now - lastFetch > 30000) {
    fetching = true;
    void db
      .from("hv")
      .select("*")
      .then(({ data, error }) => {
        fetching = false;
        if (error || !data) return;
        lastFetch = now;
        cache = new Map((data as HvDoc[]).map((r) => [r.id, r]));
        emitHook("scoresLoaded");
      });
  }
  return cache;
}

export function connectScores(): void {
  db = getSupabase();
  if (!db) return;
  registerHook("commPublish", (d) => publishScore(d as Record<string, unknown>));
  registerHook("scoreDocs", () => scoreDocs());
  scoreDocs(); // load now, so the first board opened is not empty
}
