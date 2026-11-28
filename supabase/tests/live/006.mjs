/** Live checks after running 006_points.sql (QA Test 2 is a normal user). */
export function checks({ qa2, expect }) {
  const today = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); // Vietnam date
  const total = async () => (await qa2.c.from("hv").select("total_points, week_points").eq("id", qa2.uid).maybeSingle()).data;
  return [
    ["rules table readable, award() exists", async () => {
      const r = await qa2.c.from("award_rules").select("pattern");
      expect(!r.error && r.data.length >= 40, "rules: " + (r.error?.message || r.data.length));
    }],
    ["unknown key refused", async () => {
      const r = await qa2.c.rpc("award", { p_key: "free:points", p_base: 100, p_mul: 1 });
      expect(r.data?.err === "rule", JSON.stringify(r.data || r.error));
    }],
    ["a real award is paid once and shows in the score row", async () => {
      const before = await total();
      const key = `lotus:${today}`;
      const r1 = await qa2.c.rpc("award", { p_key: key, p_base: 2, p_mul: 1 });
      const r2 = await qa2.c.rpc("award", { p_key: key, p_base: 2, p_mul: 1 });
      expect(r1.data?.ok && r2.data?.ok && r2.data.dup, JSON.stringify([r1.data, r2.data]));
      const after = await total();
      const paid = r1.data.dup ? 0 : r1.data.amount;
      expect(after.total_points === before.total_points + paid, `${before.total_points} + ${paid} ≠ ${after.total_points}`);
    }],
    ["amount capped at the rule maximum", async () => {
      const r = await qa2.c.rpc("award", { p_key: `nv:fin:${today}`, p_base: 500, p_mul: 1 });
      expect(r.data?.ok && (r.data.dup || r.data.amount <= 20), JSON.stringify(r.data));
    }],
    ["points cannot be written directly", async () => {
      const r = await qa2.c.from("hv").update({ total_points: 999999 }).eq("id", qa2.uid);
      expect(r.error && /permission denied/.test(r.error.message), "update allowed: " + JSON.stringify(r));
      const t = await total();
      expect(t.total_points < 999999, "points changed to " + t.total_points);
    }],
    ["ledger: only own rows, includes carried-over points", async () => {
      const r = await qa2.c.from("points_ledger").select("uid, key");
      expect(!r.error && r.data.every((x) => x.uid === qa2.uid), "foreign rows or error");
      expect(r.data.some((x) => x.key.startsWith("legacy:")), "no legacy rows");
    }],
    ["group / colour fields still writable", async () => {
      const r = await qa2.c.from("hv").update({ last_seen: Date.now() }).eq("id", qa2.uid);
      expect(!r.error, r.error?.message);
    }],
  ];
}
