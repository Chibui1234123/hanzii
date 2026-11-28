/**
 * Learning progress is kept in this browser (spec §20). When a DIFFERENT
 * account logs in on the same browser, the previous account's local progress
 * is cleared so two people never share points, streaks or rights.
 */
import { ls } from "@/lib/storage";

const ACCT = "nh:acct";
/** Device settings that are not progress and survive an account switch. */
const KEEP = new Set(["nh:acct", "nh:qa", "nh:qaclock", "nh:sfx", "nh:mspy", "nh:h", "nh:c"]);

export function switchAccount(id: string): boolean {
  const last = ls.get(ACCT);
  if (last === id) return false;
  if (last) {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && (k.startsWith("nh:") || k.startsWith("nowhanzi")) && !KEEP.has(k)) keys.push(k);
    }
    // raw removal: clearing another account's data is not a "change" to upload
    keys.forEach((k) => localStorage.removeItem(k));
  }
  ls.set(ACCT, id);
  return !!last;
}
