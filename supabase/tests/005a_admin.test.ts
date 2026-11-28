/** 005 A1 — admin role (plan 22.1). */
import { beforeAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { freshDb, type Db } from "./db";

let db: Db;
let owner: string;
let learner: string;

beforeAll(async () => {
  // live order: 001–004 already ran, the owner is in `owners`, then 005 runs
  db = await freshDb("004");
  owner = await db.user("Chi");
  learner = await db.user("Bob");
  await db.su("insert into owners values ($1)", [owner]);
  await db.pg.exec(readFileSync(join(__dirname, "..", "migrations", "005_roles.sql"), "utf8"));
}, 60000);

describe("A1 admin role", () => {
  it("the existing owner becomes the first admin", async () => {
    expect((await db.su("select uid from admins"))).toEqual([{ uid: owner }]);
    expect((await db.as(owner, "select public.is_admin() a"))[0].a).toBe(true);
    expect((await db.as(learner, "select public.is_admin() a"))[0].a).toBe(false);
  });

  it("old builds: is_owner() gives the same answer", async () => {
    expect((await db.as(owner, "select public.is_owner() a"))[0].a).toBe(true);
    expect((await db.as(learner, "select public.is_owner() a"))[0].a).toBe(false);
  });

  it("logged-out visitors cannot ask is_admin()", async () => {
    expect(await db.err(db.anon("select public.is_admin()"))).toMatch(/permission denied/);
  });

  it("nobody can make themselves admin from the app", async () => {
    expect(await db.err(db.as(learner, "insert into admins values ($1)", [learner]))).toMatch(/permission denied/);
    expect(await db.err(db.as(learner, "select * from admins"))).toMatch(/permission denied/);
  });

  it("admin log: only admins read it, nobody writes it directly", async () => {
    await db.su("select public.admin_note('test', null, '{}')");
    expect((await db.as(owner, "select count(*)::int n from admin_log"))[0].n).toBe(1);
    expect((await db.as(learner, "select count(*)::int n from admin_log"))[0].n).toBe(0);
    expect(await db.err(db.as(owner, "insert into admin_log (action) values ('x')"))).toMatch(/permission denied/);
    expect(await db.err(db.as(owner, "select public.admin_note('x', null, '{}')"))).toMatch(/permission denied/);
  });

  it("admin still makes codes, learner cannot", async () => {
    expect((await db.as(owner, "select public.make_code('campus') c"))[0].c).toMatch(/^NHK-/);
    expect(await db.err(db.as(learner, "select public.make_code('campus')"))).toMatch(/not owner|not admin/);
  });

  it("running 005 twice is safe", async () => {
    await db.pg.exec(readFileSync(join(__dirname, "..", "migrations", "005_roles.sql"), "utf8"));
    expect((await db.su("select count(*)::int n from admins"))[0].n).toBe(1);
  });
});
