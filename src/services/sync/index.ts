/**
 * Progress sync per account (table `progress`, supabase/migrations/004).
 * - Every change to a synced key marks the device "dirty" and uploads 4 s later.
 * - On login / page load: server copy newer and nothing new here → load it
 *   (page reloads once); both changed → merge (points max, paid awards united).
 * - Coming back to the tab: if another device saved meanwhile, load it.
 * Device bookkeeping: `nh:syncBase` (server time of the copy we hold),
 * `nh:syncPts` (points of that copy, so both devices' gains add up),
 * `nh:syncDirty` (changes not uploaded yet).
 */
import { onStorageChange } from "@/lib/storage";
import { getSupabase } from "../supabase";
import { currentUser } from "../auth/store";
import { isSynced, snapshot, applySnapshot, type Snapshot } from "./keys";
import { mergeSnapshots } from "./merge";
import { reloadWhenSafe } from "./reload";

const BASE = "nh:syncBase";
const DIRTY = "nh:syncDirty";
const PTS = "nh:syncPts";
let timer: ReturnType<typeof setTimeout> | null = null;
let inflight: Promise<void> | null = null;
/** counts local changes, so a change made during an upload stays "not uploaded" */
let changes = 0;

const raw = (k: string, v: string | null) => (v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v));
const isDirty = () => localStorage.getItem(DIRTY) === "1";
const basePts = () => (localStorage.getItem(PTS) == null ? undefined : Number(localStorage.getItem(PTS)));
const setBase = (at: string, data: Snapshot) => {
  raw(BASE, at);
  raw(PTS, data["nh:pts"] ?? "0");
};

interface Row {
  data: Snapshot;
  updated_at: string;
}

async function fetchRow(uid: string): Promise<Row | null | undefined> {
  const db = getSupabase();
  if (!db) return undefined;
  const { data, error } = await db.from("progress").select("data, updated_at").eq("uid", uid).maybeSingle();
  if (error) return undefined; // table missing or offline → do nothing
  return (data as Row | null) ?? null;
}

/**
 * Upload this device's copy (merging first if another device saved meanwhile).
 * A call during a running upload waits for it, then uploads what is left.
 */
export async function pushProgress(): Promise<void> {
  if (inflight) {
    await inflight;
    if (!isDirty()) return;
  }
  if (!inflight) inflight = upload().finally(() => (inflight = null));
  return inflight;
}

async function upload(): Promise<void> {
  const user = currentUser();
  const db = getSupabase();
  if (!user || !db) return;
  const remote = await fetchRow(user.id);
  if (remote === undefined) return;
  const seen = changes;
  let data = snapshot();
  const merged = !!remote && remote.updated_at !== localStorage.getItem(BASE);
  if (remote && merged) {
    data = mergeSnapshots(remote.data || {}, data, basePts()); // this device is the newer side
    applySnapshot(data);
  }
  const { data: saved, error } = await db.from("progress").upsert({ uid: user.id, data, updated_at: new Date().toISOString() }).select("updated_at").single();
  if (error) return;
  setBase((saved as { updated_at: string }).updated_at, data);
  if (changes === seen) raw(DIRTY, null);
  else schedule();
  if (merged) reloadWhenSafe("Đã gộp tiến độ với thiết bị khác, đang tải lại…");
}

function schedule(): void {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => void pushProgress(), 4000);
}

/**
 * Called right after login / session restore. Returns true when this device's
 * data was replaced or merged, so the caller reloads the page once.
 */
export async function pullProgress(uid: string): Promise<boolean> {
  const remote = await fetchRow(uid);
  if (remote === undefined) return false;
  if (!remote) {
    if (Object.keys(snapshot()).length) await pushProgress();
    return false;
  }
  if (remote.updated_at === localStorage.getItem(BASE) && !isDirty()) return false;
  if (!isDirty()) {
    applySnapshot(remote.data || {});
    setBase(remote.updated_at, remote.data || {});
    return true;
  }
  applySnapshot(mergeSnapshots(remote.data || {}, snapshot(), basePts()));
  setBase(remote.updated_at, remote.data || {});
  await pushProgress();
  return true;
}

/** Has another device saved since our copy? (cheap check when the tab comes back) */
export async function remoteIsNewer(uid: string): Promise<boolean> {
  const db = getSupabase();
  if (!db) return false;
  const { data } = await db.from("progress").select("updated_at").eq("uid", uid).maybeSingle();
  const at = (data as { updated_at?: string } | null)?.updated_at;
  return !!at && at !== localStorage.getItem(BASE);
}

onStorageChange((k) => {
  if (!isSynced(k) || !currentUser()) return;
  raw(DIRTY, "1");
  changes++;
  schedule();
});

if (typeof window !== "undefined")
  window.addEventListener("pagehide", () => {
    if (isDirty()) void pushProgress();
  });
