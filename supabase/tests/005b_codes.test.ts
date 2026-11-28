/** 005 A3 — each code works for one account (plan 22.3). */
import { beforeAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { freshDb, type Db } from "./db";

const SQL005 = readFileSync(join(__dirname, "..", "migrations", "005_roles.sql"), "utf8");
type R = { ok: boolean; err?: string; kind?: string };

let db: Db;
let admin: string;
let a: string;
let b: string;
let legacyShared: string;
let legacyOnce: string;
let legacyNew: string;

const redeem = async (uid: string, code: string) => (await db.as(uid, "select public.redeem_code($1) r", [code]))[0].r as R;

beforeAll(async () => {
  db = await freshDb("004");
  admin = await db.user("Chi");
  a = await db.user("Anna");
  b = await db.user("Binh");
  await db.su("insert into owners values ($1)", [admin]);
  // three codes made with the OLD make_code (before 005)
  const mk = async () => (await db.as(admin, "select public.make_code('campus') c"))[0].c as string;
  legacyShared = await mk();
  legacyOnce = await mk();
  legacyNew = await mk();
  await redeem(a, legacyShared); // old rule: shared by two accounts
  await redeem(b, legacyShared);
  await redeem(a, legacyOnce); // used by one account
  await db.pg.exec(SQL005);
}, 60000);

describe("A3 single-use codes", () => {
  it("a new code: first account gets it, a second account is refused", async () => {
    const code = (await db.as(admin, "select public.make_code('campus') c"))[0].c as string;
    expect(await redeem(a, code)).toMatchObject({ ok: true, kind: "campus" });
    expect(await redeem(b, code)).toMatchObject({ ok: false, err: "used" });
  });

  it("the same account can enter its code again (second device)", async () => {
    const code = (await db.as(admin, "select public.make_code('campus') c"))[0].c as string;
    expect((await redeem(b, code)).ok).toBe(true);
    expect((await redeem(b, code)).ok).toBe(true);
  });

  it("web pass codes are single-use too", async () => {
    const code = (await db.as(admin, "select public.make_code('web') c"))[0].c as string;
    expect(await redeem(a, code)).toMatchObject({ ok: true, kind: "web" });
    expect(await redeem(b, code)).toMatchObject({ ok: false, err: "used" });
  });

  it("old code used by one account: still that account's, nobody else's", async () => {
    expect((await redeem(a, legacyOnce)).ok).toBe(true);
    expect(await redeem(b, legacyOnce)).toMatchObject({ ok: false, err: "used" });
  });

  it("old code never used: works once from now on", async () => {
    expect((await redeem(b, legacyNew)).ok).toBe(true);
    expect(await redeem(a, legacyNew)).toMatchObject({ ok: false, err: "used" });
  });

  it("old code already shared by two accounts: closed for new accounts", async () => {
    const c = await db.user("Cuong");
    expect(await redeem(c, legacyShared)).toMatchObject({ ok: false, err: "used" });
  });

  it("a code redeem gives the card on the server", async () => {
    const code = (await db.as(admin, "select public.make_code('campus') c"))[0].c as string;
    const d = await db.user("Dung");
    await redeem(d, code);
    expect((await db.as(d, "select campus from ent"))).toEqual([{ campus: true }]);
  });

  it("logged out: cannot redeem; wrong code: 'bad'", async () => {
    expect(await db.err(db.anon("select public.redeem_code('NHK-AAAAAA-AAAA')"))).toMatch(/permission denied/);
    expect(await redeem(a, "NHK-AAAAAA-AAAA")).toMatchObject({ ok: false, err: "bad" });
  });

  it("make_code: admin only, recorded in codes + admin log", async () => {
    expect(await db.err(db.as(a, "select public.make_code('campus')"))).toMatch(/not admin/);
    const n = (await db.su("select count(*)::int n from codes where made_by = $1", [admin]))[0].n as number;
    expect(n).toBeGreaterThanOrEqual(4);
    expect((await db.as(admin, "select count(*)::int n from admin_log where action = 'make_code'"))[0].n).toBe(n);
  });

  it("only admins can list codes", async () => {
    expect((await db.as(a, "select count(*)::int n from codes"))[0].n).toBe(0);
    expect((await db.as(admin, "select count(*)::int n from codes"))[0].n as number).toBeGreaterThan(0);
    expect(await db.err(db.as(a, "update codes set used_by = null"))).toMatch(/permission denied/);
  });

  it("running 005 again keeps the claims", async () => {
    await db.pg.exec(SQL005);
    expect(await redeem(b, legacyOnce)).toMatchObject({ ok: false, err: "used" });
  });
});
