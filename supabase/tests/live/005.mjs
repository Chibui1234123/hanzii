/** Live checks after running 005_roles.sql (QA Test 1 / QA Test 2 are normal users). */
export function checks({ anon, qa1, qa2, expect }) {
  const denied = (r) => !!r.error || (Array.isArray(r.data) && r.data.length === 0);
  return [
    ["is_admin(): QA2 is not admin", async () => {
      const r = await qa2.c.rpc("is_admin");
      expect(!r.error, "is_admin missing → 005 not run? " + r.error?.message);
      expect(r.data === false, "expected false, got " + r.data);
    }],
    ["make_code refused for a user", async () => {
      const r = await qa2.c.rpc("make_code", { p_kind: "campus" });
      expect(r.error && /not admin/.test(r.error.message), "expected 'not admin', got " + JSON.stringify(r));
    }],
    ["admins / codes / admin_log not readable by a user", async () => {
      expect((await qa2.c.from("admins").select("uid")).error, "admins readable");
      expect(denied(await qa2.c.from("codes").select("code")), "codes readable");
      expect(denied(await qa2.c.from("admin_log").select("id")), "admin_log readable");
    }],
    ["wrong code → 'bad'", async () => {
      const r = await qa2.c.rpc("redeem_code", { p_code: "NHK-AAAAAA-AAAA" });
      expect(r.data?.err === "bad", JSON.stringify(r.data || r.error));
    }],
    ["★ cannot be faked", async () => {
      await qa2.c.from("hv").update({ vip: true }).eq("id", qa2.uid);
      const { data } = await qa2.c.from("hv").select("vip").eq("id", qa2.uid).maybeSingle();
      const { data: ent } = await qa2.c.from("ent").select("campus").maybeSingle();
      expect(data && data.vip === !!ent?.campus, `vip ${data?.vip} but card ${!!ent?.campus}`);
    }],
    ["name cannot be faked", async () => {
      await qa2.c.from("hv").update({ nickname: "Admin" }).eq("id", qa2.uid);
      const { data } = await qa2.c.from("hv").select("nickname").eq("id", qa2.uid).maybeSingle();
      expect(data?.nickname === "QA Test 2", "nickname " + data?.nickname);
    }],
    ["logged out: no scores, names, boards, redeem", async () => {
      expect(denied(await anon.from("hv").select("id").limit(1)), "hv readable");
      expect(denied(await anon.from("profiles").select("id").limit(1)), "profiles readable");
      expect((await anon.rpc("school_total")).error, "school_total open");
      expect((await anon.rpc("prize_board", { p_wk: "2026-W49" })).error, "prize_board open");
      expect((await anon.rpc("redeem_code", { p_code: "NHK-AAAAAA-AAAA" })).error, "redeem open");
    }],
    ["logged out: sign-up check still works", async () => {
      const r = await anon.rpc("username_available", { p_username: "qa-free-name-xyz" });
      expect(!r.error && r.data === true, JSON.stringify(r));
    }],
    ["logged in: boards still work", async () => {
      const t = await qa1.c.rpc("school_total");
      expect(!t.error && Number(t.data) > 0, JSON.stringify(t));
      const h = await qa1.c.from("hv").select("id").limit(5);
      expect(!h.error && h.data.length > 0, JSON.stringify(h.error));
    }],
  ];
}
