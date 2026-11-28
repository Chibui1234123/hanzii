/** 006 A2 — points counted on the server (plan 22.2). */
import { beforeAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { freshDb, type Db } from "./db";

const sql = (f: string) => readFileSync(join(__dirname, "..", "migrations", f), "utf8");
type A = { ok: boolean; err?: string; dup?: boolean; amount?: number; total?: number; week_points?: number };

let db: Db;
let a: string;
let b: string;
let old: string;
let today = "";
let wk = "";

const award = async (uid: string, key: string, base: number, mul = 1) =>
  (await db.as(uid, "select public.award($1, $2, $3) r", [key, base, mul]))[0].r as A;
const hv = async (uid: string) => (await db.su("select total_points, week, week_points, lw from hv where id = $1", [uid]))[0];

beforeAll(async () => {
  db = await freshDb("004");
  a = await db.user("Anna");
  b = await db.user("Binh");
  old = await db.user("Cuong");
  // Cuong had points before 006 (self-reported): 70 total, 20 this week
  const w = (await db.su("select to_char((now() at time zone 'Asia/Ho_Chi_Minh')::date, 'IYYY-\"W\"IW') w"))[0].w as string;
  await db.as(old, "insert into hv (id, total_points, week_points, week) values ($1, 70, 20, $2)", [old, w]);
  await db.pg.exec(sql("005_roles.sql"));
  await db.pg.exec(sql("006_points.sql"));
  today = (await db.su("select public.vn_today()::text d"))[0].d as string;
  wk = (await db.su("select public.iso_week(public.vn_today()) w"))[0].w as string;
}, 60000);

describe("A2 award rules", () => {
  it("pays a known key once, creates the score row, sets the week", async () => {
    expect(await award(a, `checkin:${today}`, 5)).toMatchObject({ ok: true, amount: 5, total: 5, week_points: 5 });
    expect(await award(a, `checkin:${today}`, 5)).toMatchObject({ ok: true, dup: true, total: 5 });
    expect(await hv(a)).toMatchObject({ total_points: 5, week: wk, week_points: 5 });
  });

  it("caps the amount at the rule's maximum", async () => {
    expect(await award(a, "gt:done:3", 999)).toMatchObject({ ok: true, amount: 20 });
  });

  it("refuses unknown keys, zero amounts, bad lesson numbers", async () => {
    expect((await award(a, "free:points", 10)).err).toBe("rule");
    expect((await award(a, "gt:done:56", 20)).err).toBe("rule");
    expect((await award(a, "gt:done:4", 0)).err).toBe("amount");
    expect((await award(a, "gt:done:4", -50)).err).toBe("amount");
  });

  it("daily keys: only today ±1 day", async () => {
    expect((await award(a, "lotus:2020-01-01", 2)).err).toBe("date");
    const tomorrow = (await db.su("select (public.vn_today() + 1)::text d"))[0].d as string;
    expect((await award(a, `lotus:${tomorrow}`, 2)).ok).toBe(true);
  });

  it("x2 only during 20:00–21:00 Vietnam time", async () => {
    const hour = Number((await db.su("select extract(hour from now() at time zone 'Asia/Ho_Chi_Minh') h"))[0].h);
    const r = await award(a, `fb:${today}`, 3, 2);
    expect(r.amount).toBe(hour === 20 ? 6 : 3);
  });

  it("per-day cap (thắng thách đấu ≤ 10/day)", async () => {
    for (let i = 0; i < 10; i++) expect((await award(b, `td:win:g1:${today}:opp${i}`, 8)).ok).toBe(true);
    expect((await award(b, `td:win:g1:${today}:opp10`, 8)).err).toBe("cap");
  });

  it("min gap between table games (45 s)", async () => {
    expect((await award(b, "cdq:111", 8)).ok).toBe(true);
    expect((await award(b, "cdq:222", 8)).err).toBe("gap");
  });

  it("school weekly +20 only when the school reached 1.000 this week", async () => {
    expect((await award(b, `tuan:${wk}`, 20)).err).toBe("rule");
    await db.su("update hv set week_points = 1000, total_points = 1000 where id = $1", [old]);
    expect((await award(b, "tuan:2020-W01", 20)).err).toBe("rule");
    expect((await award(b, `tuan:${wk}`, 20)).ok).toBe(true);
  });

  it("only known badge ids", async () => {
    expect((await award(b, "badge:p100", 10)).ok).toBe(true);
    expect((await award(b, "badge:fake", 10)).err).toBe("rule");
  });

  it("logged out: cannot award", async () => {
    expect(await db.err(db.anon("select public.award('checkin:2026-01-01', 5, 1)"))).toMatch(/permission denied/);
  });
});

describe("A2 locked point columns", () => {
  it("a learner cannot write points, week, last week, ★ or name", async () => {
    for (const col of ["total_points = 999999", "week_points = 500", "week = '2099-W01'", "lw = '{}'", "vip = true", "nickname = 'x'"])
      expect(await db.err(db.as(a, `update hv set ${col} where id = $1`, [a])), col).toMatch(/permission denied/);
  });

  it("a learner can still write group / arcade / colour fields", async () => {
    await db.as(a, "update hv set color = '#EA0000', group_code = 'ABC123', ab = '{}' where id = $1", [a]);
    expect((await db.su("select color, group_code from hv where id = $1", [a]))[0]).toEqual({ color: "#EA0000", group_code: "ABC123" });
  });

  it("a new learner can create their row only without points", async () => {
    const c = await db.user("Dung");
    expect(await db.err(db.as(c, "insert into hv (id, total_points) values ($1, 50)", [c]))).toMatch(/permission denied/);
    await db.as(c, "insert into hv (id, color) values ($1, '#000')", [c]);
    expect((await hv(c)).total_points).toBe(0);
  });

  it("ledger: each learner sees only their own rows; nobody writes it directly", async () => {
    const mine = (await db.as(a, "select count(*)::int n from points_ledger"))[0].n as number;
    const all = (await db.su("select count(*)::int n from points_ledger where uid = $1", [a]))[0].n;
    expect(mine).toBe(all);
    expect(await db.err(db.as(a, "insert into points_ledger (uid, key, base, amount) values ($1, 'x', 1, 1)", [a]))).toMatch(/permission denied/);
  });
});

describe("A2 week roll-over and carried-over points", () => {
  it("existing points are kept and recorded as legacy history", async () => {
    const rows = await db.su("select key, amount from points_ledger where uid = $1 and key like 'legacy:%' order by key", [old]);
    expect(rows).toEqual(expect.arrayContaining([{ key: "legacy:before", amount: 50 }, { key: `legacy:${wk}`, amount: 20 }]));
    expect(rows.length).toBe(2);
  });

  it("a new week moves this week's points to last week (lw)", async () => {
    await db.su("update hv set week = '2026-W01', week_points = 30, total_points = 100 where id = $1", [b]);
    const r = await award(b, `nv:chat:${today}`, 3);
    expect(r).toMatchObject({ ok: true, week_points: 3, total: 103 });
    expect((await hv(b)).lw).toEqual({ wk: "2026-W01", wp: 30 });
  });

  it("two devices sending the same key at the same moment: paid once", async () => {
    const c = await db.user("Giang");
    const rs = await Promise.all([award(c, "gt:done:9", 20), award(c, "gt:done:9", 20)]);
    expect(rs.filter((r) => r.ok && !r.dup).length).toBe(1);
    expect((await hv(c)).total_points).toBe(20);
  });

  it("running 006 again keeps everything", async () => {
    const before = (await db.su("select count(*)::int n from points_ledger"))[0].n;
    await db.pg.exec(sql("006_points.sql"));
    expect((await db.su("select count(*)::int n from points_ledger"))[0].n).toBe(before);
    expect((await award(a, `checkin:${today}`, 5)).dup).toBe(true);
  });
});

describe("A2 every award the app sends is accepted (one example per award call)", () => {
  it("all 48 key shapes pass the rules", async () => {
    const D = today;
    const keys = [
      `checkin:${D}`, `lotus:${D}`, `fb:${D}`, `nv:rev:${D}`, `nv:chat:${D}`, `nv:fin:${D}`, `ai:${D}:0`, `ai:${D}:4`,
      `blitz:${D}`, `read:${D}`, "dl:nowhanzi-so-tay-nhap-mon-1.pdf", `rv:scene:${D}`, `rv:word:${D}`,
      `say:你好:${D}`, `send:谢谢:${D}`, `pq:老师好:${D}`, `pa:加油:${D}`, `game:match:${D}`, `game:whack:${D}`,
      `arcbest:g3:${D}`, `td:win:g2:${D}:3f2a1b4c-5d6e-4f70-8a9b-0c1d2e3f4a5b`, `td:win:g1:${D}:Bot Tiểu Long`,
      "cdq:1795670884721", `rp:3:2:A:${D}`, `duo:3:2:${D}`, "gt:b:3:2", "gt:words:3:2", "gt:listen:3", "gt:done:55",
      "gt:q:3:12", "gt:combo:3:12", "gt:write:3:你", "ms:cafe", `ms:cafe:${D}`, "gate:5", "gate:55",
      "chao:k7m2qx9a", `duocchao:QA Test 1:${D}`, "gp:vao:ABC123", "gp:tao:XYZ789", "badge:first", "badge:p500",
      `bm:viet:人:${D}`, `bm:tu:人:${D}`, `bm:noi:人:${D}`, `bm:on:1:${D}`, `warm:${D}:1:2`, `quiz:1:${D}`,
    ];
    const u = await db.user("Keytest");
    const refused: string[] = [];
    for (const k of keys) {
      const r = await award(u, k, 1);
      if (!r.ok) refused.push(`${k} → ${r.err}`);
    }
    expect(refused).toEqual([]);
    expect(keys.length).toBe(48);
  });
});

describe("A2 how the app saves its own fields (bug found 28/11: upsert refused)", () => {
  it("an upsert (rewrites id / updated_at) is refused — the app must not use it", async () => {
    const q = `insert into hv (id, color, updated_at) values ($1, '#111', now())
               on conflict (id) do update set id = excluded.id, color = excluded.color, updated_at = excluded.updated_at`;
    expect(await db.err(db.as(a, q, [a]))).toMatch(/permission denied/);
  });

  it("update of own fields works; insert works for a brand-new row", async () => {
    await db.as(a, "update hv set color = '#222', group_code = 'G1', ab = '{}' where id = $1", [a]);
    expect((await db.su("select color from hv where id = $1", [a]))[0].color).toBe("#222");
    const n = await db.user("Newbie");
    await db.as(n, "insert into hv (id, color, hsk_level, last_seen, group_code, group_name, is_group_owner, kicked_members, joined_at, group_is_public, ab) values ($1, '#333', 1, 1, '', '', 0, '[]', 0, 0, '{}')", [n]);
    expect((await db.su("select color, total_points from hv where id = $1", [n]))[0]).toEqual({ color: "#333", total_points: 0 });
  });
});
