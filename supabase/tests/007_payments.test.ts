/** 007 B1 — payment confirmation (plan 22.5). */
import { beforeAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { freshDb, type Db } from "./db";

const sql = (f: string) => readFileSync(join(__dirname, "..", "migrations", f), "utf8");
type J = { ok: boolean; err?: string; id?: number; ref?: string; status?: string; uid?: string };

let db: Db;
let admin: string;
let a: string;
let b: string;

const one = async (uid: string, q: string, p: unknown[] = []) => (await db.as(uid, q, p))[0];
const card = async (uid: string) => !!(await db.su("select campus from ent where uid = $1", [uid]))[0]?.campus;

beforeAll(async () => {
  db = await freshDb("004");
  admin = await db.user("Chi");
  a = await db.user("Anna");
  b = await db.user("Binh");
  await db.su("insert into owners values ($1)", [admin]);
  for (const f of ["005_roles.sql", "006_points.sql", "007_payments.sql"]) await db.pg.exec(sql(f));
}, 60000);

describe("B1 payment code", () => {
  it("each account has a fixed 6-character code; different accounts differ", async () => {
    const r1 = (await one(a, "select public.pay_ref() r")).r as string;
    const r2 = (await one(a, "select public.pay_ref() r")).r as string;
    const rb = (await one(b, "select public.pay_ref() r")).r as string;
    expect(r1).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
    expect(r1).toBe(r2);
    expect(rb).not.toBe(r1);
  });

  it("logged out: no code", async () => {
    expect(await db.err(db.anon("select public.pay_ref()"))).toMatch(/permission denied/);
  });
});

describe("B1 learner request", () => {
  it("'Tôi đã chuyển khoản' creates one pending request (pressing again returns the same)", async () => {
    const r1 = (await one(a, "select public.request_payment(49000) r")).r as J;
    const r2 = (await one(a, "select public.request_payment(49000) r")).r as J;
    expect(r1).toMatchObject({ ok: true, status: "pending" });
    expect(r2.id).toBe(r1.id);
    expect(r1.ref).toBe((await one(a, "select public.pay_ref() r")).r);
  });

  it("a learner sees only their own requests and cannot change them", async () => {
    expect((await one(b, "select count(*)::int n from payments")).n).toBe(0);
    expect(await db.err(db.as(a, "update payments set status = 'confirmed'"))).toMatch(/permission denied/);
    expect(await db.err(db.as(a, "insert into payments (uid, amount, ref) values ($1, 1, 'X')", [a]))).toMatch(/permission denied/);
  });

  it("learners cannot use admin functions", async () => {
    for (const q of ["select public.admin_payments(null)", "select public.admin_confirm(1)", "select public.admin_reject(1, 'x')", "select public.admin_confirm_ref('AAAAAA', 1)"])
      expect(await db.err(db.as(a, q)), q).toMatch(/not admin/);
  });
});

describe("B1 admin", () => {
  it("lists pending requests with username, email and code", async () => {
    const rows = await db.as(admin, "select username, email, amount, ref, status, has_card from public.admin_payments(null)");
    expect(rows).toEqual([{ username: "Anna", email: "anna@test.local", amount: 49000, ref: expect.any(String), status: "pending", has_card: false }]);
  });

  it("confirm gives the card, logs it, and the ★ appears", async () => {
    const id = (await db.su("select id from payments where uid = $1", [a]))[0].id;
    await db.as(a, "insert into hv (id, color) values ($1, '#000')", [a]);
    expect(((await one(admin, "select public.admin_confirm($1) r", [id])).r as J).ok).toBe(true);
    expect(await card(a)).toBe(true);
    expect((await db.su("select vip from hv where id = $1", [a]))[0].vip).toBe(true);
    expect((await db.su("select status from payments where id = $1", [id]))[0].status).toBe("confirmed");
    expect((await one(admin, "select count(*)::int n from admin_log where action = 'confirm_payment'")).n).toBe(1);
  });

  it("a card holder cannot open a new request", async () => {
    expect(((await one(a, "select public.request_payment(49000) r")).r as J).err).toBe("owned");
  });

  it("confirm by the code on the bank statement (learner never pressed the button)", async () => {
    const ref = (await one(b, "select public.pay_ref() r")).r as string;
    expect(((await one(admin, "select public.admin_confirm_ref($1, 49000) r", [ref.toLowerCase()])).r as J)).toMatchObject({ ok: true, uid: b });
    expect(await card(b)).toBe(true);
    expect(((await one(admin, "select public.admin_confirm_ref('ZZZZZZ', 1) r")).r as J).err).toBe("missing");
  });

  it("reject: request closed with a note the learner can read", async () => {
    const c = await db.user("Cuong");
    const r = (await one(c, "select public.request_payment(49000) r")).r as J;
    expect(((await one(admin, "select public.admin_reject($1, 'Chưa nhận được tiền') r", [r.id])).r as J).ok).toBe(true);
    expect(await one(c, "select status, note from payments")).toEqual({ status: "rejected", note: "Chưa nhận được tiền" });
    expect(await card(c)).toBe(false);
    // the learner can ask again after a rejection
    expect(((await one(c, "select public.request_payment(49000) r")).r as J).status).toBe("pending");
  });

  it("max 5 requests a day per account", async () => {
    const d = await db.user("Dung");
    for (let i = 0; i < 5; i++) {
      const r = (await one(d, "select public.request_payment(49000) r")).r as J;
      await db.as(admin, "select public.admin_reject($1, 'x')", [r.id]);
    }
    expect(((await one(d, "select public.request_payment(49000) r")).r as J).err).toBe("many");
  });

  it("running 007 again keeps the payments", async () => {
    const n = (await db.su("select count(*)::int n from payments"))[0].n;
    await db.pg.exec(sql("007_payments.sql"));
    expect((await db.su("select count(*)::int n from payments"))[0].n).toBe(n);
  });
});
