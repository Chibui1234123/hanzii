/**
 * Baseline: migrations 001–004 run on the local copy and behave like the live
 * database today. The "gap" tests document the holes that Phase A closes —
 * they flip to the opposite expectation in 005/006 tests.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { freshDb, type Db } from "./db";

let db: Db;
let a: string;
let b: string;

beforeAll(async () => {
  db = await freshDb("004");
  a = await db.user("Alice");
  b = await db.user("Bob");
}, 60000);

describe("baseline 001–004", () => {
  it("creates a profile per account and logs in by username", async () => {
    expect(await db.anon("select username from profiles order by username")).toEqual([{ username: "Alice" }, { username: "Bob" }]);
    const r = await db.anon("select public.login_email('alice', 'local-fake-pass') e");
    expect(r[0].e).toBe("alice@test.local");
  });

  it("a learner writes only their own score row", async () => {
    await db.as(a, "insert into hv (id, total_points, week_points, week) values ($1, 10, 10, '2026-W48')", [a]);
    expect(await db.err(db.as(b, "update hv set total_points = 5 where id = $1", [a]))).toBe("");
    expect((await db.su("select total_points from hv where id = $1", [a]))[0].total_points).toBe(10); // RLS: Bob's update hit 0 rows
  });

  it("only the owner can make codes", async () => {
    expect(await db.err(db.as(a, "select public.make_code('campus')"))).toMatch(/not owner/);
    await db.su("insert into owners values ($1)", [a]);
    const code = (await db.as(a, "select public.make_code('campus') c"))[0].c as string;
    expect(code).toMatch(/^NHK-[A-Z2-9]{6}-[A-Z2-9]{4}$/);
  });

  it("GAP G1 (today): a learner can set any points on their own row", async () => {
    await db.as(a, "update hv set total_points = 999999, week_points = 999999 where id = $1", [a]);
    expect((await db.su("select total_points from hv where id = $1", [a]))[0].total_points).toBe(999999);
  });

  it("GAP G2 (today): one code unlocks two accounts", async () => {
    const code = (await db.as(a, "select public.make_code('campus') c"))[0].c as string;
    const r1 = (await db.as(a, "select public.redeem_code($1) r", [code]))[0].r as { ok: boolean };
    const r2 = (await db.as(b, "select public.redeem_code($1) r", [code]))[0].r as { ok: boolean };
    expect([r1.ok, r2.ok]).toEqual([true, true]);
  });

  it("GAP G3 (today): a learner can set the ★ on their own row", async () => {
    await db.as(b, "insert into hv (id, vip) values ($1, true)", [b]);
    expect((await db.su("select vip from hv where id = $1", [b]))[0].vip).toBe(true);
  });

  it("GAP G4 (today): a logged-out visitor can read scores", async () => {
    expect((await db.anon("select count(*)::int n from hv"))[0].n).toBe(2);
  });
});
