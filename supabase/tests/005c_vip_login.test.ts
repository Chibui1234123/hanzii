/** 005 A4 (★ from the server) + A5 (login-only reads) — plan 22.4. */
import { beforeAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { freshDb, type Db } from "./db";

let db: Db;
let admin: string;
let a: string;
let b: string;

beforeAll(async () => {
  db = await freshDb("004");
  admin = await db.user("Chi");
  a = await db.user("Anna");
  b = await db.user("Binh");
  await db.su("insert into owners values ($1)", [admin]);
  // before 005: Binh faked a ★ on his row
  await db.as(b, "insert into hv (id, vip, total_points, week_points, week) values ($1, true, 5, 5, '2026-W48')", [b]);
  await db.as(a, "insert into hv (id, total_points, week_points, week) values ($1, 7, 7, '2026-W48')", [a]);
  await db.pg.exec(readFileSync(join(__dirname, "..", "migrations", "005_roles.sql"), "utf8"));
}, 60000);

const vip = async (uid: string) => (await db.su("select vip from hv where id = $1", [uid]))[0].vip;

describe("A4 ★ from the server", () => {
  it("running 005 removes a faked ★", async () => {
    expect(await vip(b)).toBe(false);
  });

  it("writing vip = true from the app has no effect", async () => {
    await db.as(b, "update hv set vip = true where id = $1", [b]);
    expect(await vip(b)).toBe(false);
  });

  it("redeeming a card turns the ★ on at once", async () => {
    const code = (await db.as(admin, "select public.make_code('campus') c"))[0].c as string;
    await db.as(a, "select public.redeem_code($1)", [code]);
    expect(await vip(a)).toBe(true);
  });

  it("a web pass alone gives no ★", async () => {
    const code = (await db.as(admin, "select public.make_code('web') c"))[0].c as string;
    await db.as(b, "select public.redeem_code($1)", [code]);
    expect(await vip(b)).toBe(false);
  });

  it("the shown name is still the username", async () => {
    await db.as(b, "update hv set nickname = 'Admin' where id = $1", [b]);
    expect((await db.su("select nickname from hv where id = $1", [b]))[0].nickname).toBe("Binh");
  });
});

describe("A5 login required", () => {
  it("logged out: no scores, names, cards, progress, board functions", async () => {
    for (const t of ["hv", "profiles", "ent", "progress"])
      expect(await db.err(db.anon(`select * from ${t}`)), t).toMatch(/permission denied/);
    for (const f of ["school_total()", "week_board('2026-W48')", "prize_board('2026-W48')", "is_owner()"])
      expect(await db.err(db.anon(`select public.${f}`)), f).toMatch(/permission denied/);
  });

  it("logged out: sign-up check and username login still work", async () => {
    expect((await db.anon("select public.username_available('newname') x"))[0].x).toBe(true);
    expect((await db.anon("select public.login_email('anna', 'local-fake-pass') e"))[0].e).toBe("anna@test.local");
  });

  it("logged in: boards and the score table work", async () => {
    expect((await db.as(a, "select count(*)::int n from hv"))[0].n).toBe(2);
    expect((await db.as(a, "select username from profiles where id = $1", [b]))[0].username).toBe("Binh");
    expect(Number((await db.as(a, "select public.school_total() t"))[0].t)).toBe(12);
    expect((await db.as(a, "select count(*)::int n from public.week_board('2026-W48')"))[0].n).toBe(2);
  });

  it("the report query at the end of 005 runs", async () => {
    const r = await db.su(`select count(*)::int n from (select code from public.used_codes where uid is not null
      group by code having count(distinct uid) > 1) s`);
    expect(r[0].n).toBe(0);
  });
});
