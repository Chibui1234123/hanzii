/** 008 — admin step 1: admins out of points/boards; admin read + statistics functions. */
import { beforeAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { freshDb, type Db } from "./db";

const sql = (f: string) => readFileSync(join(__dirname, "..", "migrations", f), "utf8");
type J = Record<string, unknown>;

let db: Db;
let admin: string;
let a: string;
let b: string;
let today = "";
let wk = "";

const award = async (uid: string, key: string, base: number) =>
  (await db.as(uid, "select public.award($1, $2, 1) r", [key, base]))[0].r as J;

beforeAll(async () => {
  db = await freshDb("004");
  admin = await db.user("Chi");
  a = await db.user("Anna");
  b = await db.user("Binh");
  await db.su("insert into owners values ($1)", [admin]);
  // before 008 the admin had played and earned points
  for (const f of ["005_roles.sql", "006_points.sql", "007_payments.sql"]) await db.pg.exec(sql(f));
  today = (await db.su("select public.vn_today()::text d"))[0].d as string;
  wk = (await db.su("select public.iso_week(public.vn_today()) w"))[0].w as string;
  await award(admin, `checkin:${today}`, 5);
  await db.pg.exec(sql("008_admin.sql"));
  // learners play
  await award(a, `checkin:${today}`, 5);
  await award(a, "gt:done:1", 20);
  await award(b, `checkin:${today}`, 5);
  // one sign-up 3 days ago, one confirmed payment today
  await db.su("update auth.users set created_at = now() - interval '3 days' where id = $1", [b]);
  const pid = ((await db.as(a, "select public.request_payment(49000) r"))[0].r as { id: number }).id;
  await db.as(admin, "select public.admin_confirm($1)", [pid]);
}, 60000);

describe("admins are not players", () => {
  it("an admin earns no new points (award pays nothing, no ledger row)", async () => {
    const before = (await db.su("select total_points from hv where id = $1", [admin]))[0].total_points;
    const r = await award(admin, "gt:done:2", 20);
    expect(r.ok).toBe(true);
    expect(r.amount).toBeUndefined();
    expect((await db.su("select total_points from hv where id = $1", [admin]))[0].total_points).toBe(before);
    expect((await db.su("select count(*)::int n from points_ledger where uid = $1 and key = 'gt:done:2'", [admin]))[0].n).toBe(0);
  });

  it("boards and the school total leave the admin out (even older points)", async () => {
    const names = (await db.as(a, "select nickname from public.week_board($1)", [wk])).map((r) => r.nickname);
    expect(names).toEqual(["Anna", "Binh"]);
    expect((await db.as(a, "select nickname from public.prize_board($1)", [wk])).map((r) => r.nickname)).not.toContain("Chi");
    expect(Number((await db.as(a, "select public.school_total() t"))[0].t)).toBe(30);
  });

  it("learners still earn normally", async () => {
    expect((await award(b, "gt:done:1", 20)).amount).toBe(20);
  });
});

describe("admin read functions", () => {
  it("learners cannot call any of them", async () => {
    for (const q of ["select public.admin_users('', 50, 0)", "select public.admin_user($1)", "select public.admin_prize_review('x', 10)", "select public.admin_stats_overview()", "select public.admin_stats_series('active', 7)"])
      expect(await db.err(db.as(a, q, q.includes("$1") ? [a] : [])), q).toMatch(/not admin/);
  });

  it("learners list: newest first, search by name, email or payment code", async () => {
    const all = await db.as(admin, "select username, card, is_admin, total_count from public.admin_users('', 50, 0)");
    expect(all.length).toBe(3);
    expect(Number(all[0].total_count)).toBe(3);
    expect(all.find((r) => r.username === "Anna")?.card).toBe(true);
    expect(all.find((r) => r.username === "Chi")?.is_admin).toBe(true);
    expect((await db.as(admin, "select username from public.admin_users('binh', 50, 0)")).map((r) => r.username)).toEqual(["Binh"]);
    expect((await db.as(admin, "select username from public.admin_users('anna@test', 50, 0)")).map((r) => r.username)).toEqual(["Anna"]);
    const ref = (await db.as(a, "select public.pay_ref() r"))[0].r as string;
    expect((await db.as(admin, "select username from public.admin_users($1, 50, 0)", [ref.toLowerCase()])).map((r) => r.username)).toEqual(["Anna"]);
  });

  it("learner detail: points, card, activity", async () => {
    const d = (await db.as(admin, "select public.admin_user($1) r", [a]))[0].r as J;
    expect(d).toMatchObject({ username: "Anna", total_points: 25, card: true, awards: 2, active_days: 1 });
  });

  it("admins can read a learner's point history and payments directly", async () => {
    expect((await db.as(admin, "select count(*)::int n from points_ledger where uid = $1", [a]))[0].n).toBe(2);
    expect((await db.as(admin, "select count(*)::int n from payments where uid = $1", [a]))[0].n).toBe(1);
  });
});

describe("prize review and statistics", () => {
  it("prize review: top learners of the week with flags", async () => {
    for (let i = 0; i < 25; i++) await db.su("insert into points_ledger (uid, key, base, mul, amount, wk) values ($1, $2, 15, 1, 15, $3)", [b, `test:${i}`, wk]);
    await db.su("update hv set week_points = week_points + 375, total_points = total_points + 375 where id = $1", [b]);
    const rows = await db.as(admin, "select username, wp, flag_day, flag_burst from public.admin_prize_review($1, 10)", [wk]);
    expect(rows[0]).toMatchObject({ username: "Binh", flag_day: true, flag_burst: true });
    expect(rows.find((r) => r.username === "Anna")).toMatchObject({ flag_day: false, flag_burst: false });
    expect(rows.map((r) => r.username)).not.toContain("Chi");
  });

  it("overview numbers leave the admin out", async () => {
    const o = (await db.as(admin, "select public.admin_stats_overview() r"))[0].r as J;
    expect(o).toMatchObject({ accounts: 2, new_today: 1, new_7d: 2, active_today: 2, card_holders: 1, revenue_7d: 49000, revenue_total: 49000, payments_waiting: 0 });
  });

  it("daily series: one row per day, zeros included", async () => {
    const s = await db.as(admin, "select day::text, value from public.admin_stats_series('signups', 7)");
    expect(s.length).toBe(7);
    expect(s[6]).toEqual({ day: today, value: 1 });
    expect(s.reduce((n, r) => n + Number(r.value), 0)).toBe(2);
    const act = await db.as(admin, "select value from public.admin_stats_series('active', 7)");
    expect(Number(act[6].value)).toBe(2);
    const rev = await db.as(admin, "select value from public.admin_stats_series('revenue', 7)");
    expect(Number(rev[6].value)).toBe(49000);
    expect(await db.err(db.as(admin, "select public.admin_stats_series('nope', 7)"))).toMatch(/bad metric/);
  });

  it("running 008 again is safe", async () => {
    await db.pg.exec(sql("008_admin.sql"));
    expect((await db.as(a, "select count(*)::int n from public.week_board($1)", [wk]))[0].n).toBe(2);
  });
});
