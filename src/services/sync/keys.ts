/** Which saved keys travel with the account (spec §20 list, minus device/test/internal keys). */

/** Keys that stay on this device only. `nh:ent` comes from the server `ent` row at login (entitlement/pull), never from another device. */
const DEVICE = new Set([
  "nh:acct", "nh:uid", "nh:qa", "nh:qaclock", "nh:devusers", "nh:devsession",
  "nh:ent", "nh:awq", "nh:sfx", "nh:mspy", "nh:syncAt", "nh:syncBase", "nh:syncPts", "nh:syncDirty",
]);

export const isSynced = (k: string) => k.startsWith("nh:") && !DEVICE.has(k);

export type Snapshot = Record<string, string>;

/** All synced keys in this browser. */
export function snapshot(): Snapshot {
  const out: Snapshot = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && isSynced(k)) out[k] = localStorage.getItem(k) ?? "";
  }
  return out;
}

/** Replace this browser's synced keys with `data` (device keys untouched). */
export function applySnapshot(data: Snapshot): void {
  const old = Object.keys(snapshot());
  old.forEach((k) => {
    if (!(k in data)) localStorage.removeItem(k);
  });
  Object.entries(data).forEach(([k, v]) => {
    if (isSynced(k)) localStorage.setItem(k, v);
  });
}
