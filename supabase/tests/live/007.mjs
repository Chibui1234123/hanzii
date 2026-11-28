/** Live checks after running 007_payments.sql (QA Test 1 / QA Test 2 are normal users). */
export function checks({ anon, qa1, qa2, expect }) {
  return [
    ["each account has a fixed payment code", async () => {
      const a = await qa2.c.rpc("pay_ref");
      const b = await qa2.c.rpc("pay_ref");
      const c = await qa1.c.rpc("pay_ref");
      expect(!a.error && /^[A-HJ-NP-Z2-9]{6}$/.test(a.data), JSON.stringify(a));
      expect(a.data === b.data && a.data !== c.data, `${a.data} ${b.data} ${c.data}`);
    }],
    ["logged out: no payment code", async () => {
      expect((await anon.rpc("pay_ref")).error, "pay_ref open");
    }],
    ["'Tôi đã chuyển khoản' → one pending request (or 'owned' for a card holder)", async () => {
      const r1 = await qa2.c.rpc("request_payment", { p_amount: 49000 });
      expect(!r1.error, r1.error?.message);
      if (r1.data.err === "owned") return;
      const r2 = await qa2.c.rpc("request_payment", { p_amount: 49000 });
      expect(r1.data.ok && r2.data.id === r1.data.id && r1.data.status === "pending", JSON.stringify([r1.data, r2.data]));
    }],
    ["a user sees only own requests and cannot confirm them", async () => {
      const mine = await qa2.c.from("payments").select("uid");
      expect(!mine.error && mine.data.every((p) => p.uid === qa2.uid), "foreign rows");
      const up = await qa2.c.from("payments").update({ status: "confirmed" }).eq("uid", qa2.uid);
      expect(up.error, "update allowed");
    }],
    ["admin functions refused for users", async () => {
      for (const [f, a] of [["admin_payments", { p_status: null }], ["admin_confirm", { p_id: 1 }], ["admin_reject", { p_id: 1, p_note: "x" }], ["admin_confirm_ref", { p_ref: "AAAAAA", p_amount: 1 }]]) {
        const r = await qa2.c.rpc(f, a);
        expect(r.error && /not admin/.test(r.error.message), `${f}: ${JSON.stringify(r.error || r.data)}`);
      }
    }],
  ];
}
