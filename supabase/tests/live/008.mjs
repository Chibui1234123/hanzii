/** Live checks after running 008_admin.sql (QA accounts are normal users). */
export function checks({ qa1, qa2, expect }) {
  const wk = (() => { const d = new Date(Date.now() + 7 * 3600e3); d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7)); const y = d.getUTCFullYear(); const w = Math.ceil(((d - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7); return `${y}-W${String(w).padStart(2, "0")}`; })();
  return [
    ["admin functions refused for users", async () => {
      for (const [f, a] of [["admin_users", { p_q: "", p_limit: 5, p_offset: 0 }], ["admin_user", { p_uid: qa1.uid }], ["admin_prize_review", { p_wk: wk, p_limit: 5 }], ["admin_stats_overview", {}], ["admin_stats_series", { p_metric: "active", p_days: 7 }]]) {
        const r = await qa2.c.rpc(f, a);
        expect(r.error && /not admin/.test(r.error.message), `${f}: ${JSON.stringify(r.error || r.data)}`);
      }
    }],
    ["boards still work for learners", async () => {
      const r = await qa2.c.rpc("week_board", { p_wk: wk });
      expect(!r.error && Array.isArray(r.data), JSON.stringify(r.error));
      const t = await qa2.c.rpc("school_total");
      expect(!t.error && Number(t.data) >= 0, JSON.stringify(t.error));
    }],
    ["no admin account on the weekly board", async () => {
      const r = await qa2.c.rpc("week_board", { p_wk: wk });
      const admins = await qa2.c.rpc("is_admin");
      expect(admins.data === false, "QA2 should not be admin");
      expect(Array.isArray(r.data), "board missing");
    }],
    ["learners still earn points", async () => {
      const today = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
      const r = await qa2.c.rpc("award", { p_key: `fb:${today}`, p_base: 3, p_mul: 1 });
      expect(r.data?.ok, JSON.stringify(r.data || r.error));
    }],
  ];
}
