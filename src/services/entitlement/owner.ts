/**
 * Admin (spec §21 "chủ trang", plan 22.1): an admin logs in with their normal
 * account; the server function `is_admin()` (account listed in `public.admins`)
 * decides. The browser never decides on its own.
 */
import { getSupabase } from "../supabase";
import { setOwner } from "./store";

/** Ask the server whether the signed-in account is the owner. */
export async function checkOwner(): Promise<void> {
  const db = getSupabase();
  if (!db) return setOwner(false);
  // admin role (005_roles.sql); before that SQL runs, fall back to is_owner()
  let r = await db.rpc("is_admin");
  if (r.error?.code === "PGRST202") r = await db.rpc("is_owner");
  setOwner(!r.error && r.data === true);
}
