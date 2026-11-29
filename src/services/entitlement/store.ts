/**
 * Learner rights (spec §6.1, §17.2, §21). Stored in `nh:ent` on this device;
 * the server table `ent` is the source of truth once it is migrated.
 * - permActive: Thẻ học viên vĩnh viễn (or owner mode on).
 * - webActive: Gói tự học website still valid.
 * - campusActive: either one — used only for the locked campus areas.
 */
import { CAMPUS } from "@/config/campus";
import { now } from "@/lib/clock";
import { ls } from "@/lib/storage";
import { emitHook, registerHook } from "../hooks";

const KEY = "nh:ent";
const ASL = "nh:asl";

export interface Entitlement {
  campus?: boolean;
  webUntil?: number;
}

const subs = new Set<() => void>();
let owner = false;

export function getEnt(): Entitlement {
  const e = ls.getJSON<Entitlement>(KEY, {}) || {};
  if (CAMPUS.unlockAll) return { ...e, campus: true, webUntil: Date.UTC(2099, 0, 1) };
  return e;
}

export function saveEnt(e: Entitlement): void {
  ls.setJSON(KEY, e);
  notifyEnt();
}

/** Owner signed in (server-confirmed). */
export const isOwnerAccount = () => owner;
/** Admins are not players (008_admin.sql): no points, not on boards. */
registerHook("isAdminAccount", () => owner);
export function setOwner(v: boolean): void {
  owner = v;
  notifyEnt();
}

/** Owner "view as unpaid learner" — on by default (spec §21). */
export const getAsLearner = () => ls.get(ASL) !== "0";
export function setAsLearner(v: boolean): void {
  ls.set(ASL, v ? "1" : "0");
  notifyEnt();
}

/** Owner rights are active (signed in and not viewing as a learner). */
export const isOwner = () => owner && !getAsLearner();

export const permActive = () => isOwner() || !!getEnt().campus;
export const webActive = () => isOwner() || (getEnt().webUntil || 0) > now();
export const campusActive = () => permActive() || webActive();

export function onEntChange(f: () => void): () => void {
  subs.add(f);
  return () => subs.delete(f);
}

export function notifyEnt(): void {
  subs.forEach((f) => {
    try {
      f();
    } catch {
      /* noop */
    }
  });
  emitHook("entChange");
}
