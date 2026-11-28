/** Learner side of payment confirmation (plan 22.5). */
import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.fn();
let rows: unknown[] = [];
const query = { select: () => query, order: () => query, limit: async () => ({ data: rows, error: null }) };
vi.mock("../supabase", () => ({ getSupabase: () => ({ rpc, from: () => query }) }));
vi.mock("../auth/store", () => ({ currentUser: () => ({ id: "u1" }) }));
const pullEnt = vi.fn(async () => {});
vi.mock("./pull", () => ({ pullEnt }));
let campus = false;
vi.mock("./store", () => ({ getEnt: () => ({ campus }) }));

const { payRef, requestPayment, checkPaid, PAY_MSG } = await import("./payment");
const { payNote } = await import("./vietqr");

beforeEach(() => {
  rpc.mockReset();
  pullEnt.mockClear();
  rows = [];
  campus = false;
});

describe("payment code in the transfer note", () => {
  it("NowHanzi + course + code, bank-safe", () => {
    expect(payNote("Thẻ học viên vĩnh viễn", "K7M2QX")).toBe("NOWHANZI THE HOC VIEN VINH VIEN K7M2QX");
    expect(payNote("Thẻ học viên vĩnh viễn")).toBe("NOWHANZI THE HOC VIEN VINH VIEN");
    expect(payNote("Thẻ học viên vĩnh viễn", "K7M2QX").length).toBeLessThanOrEqual(50);
  });

  it("payRef asks the server once per account", async () => {
    rpc.mockResolvedValue({ data: "K7M2QX", error: null });
    expect(await payRef()).toBe("K7M2QX");
    expect(await payRef()).toBe("K7M2QX");
    expect(rpc).toHaveBeenCalledTimes(1);
  });
});

describe("Tôi đã chuyển khoản", () => {
  it("returns the pending request", async () => {
    rpc.mockResolvedValue({ data: { ok: true, id: 7, ref: "K7M2QX", status: "pending" }, error: null });
    expect(await requestPayment(49000)).toEqual({ id: 7, ref: "K7M2QX", status: "pending" });
    expect(rpc).toHaveBeenCalledWith("request_payment", { p_amount: 49000 });
  });

  it("server refusals become learner messages", async () => {
    for (const err of ["owned", "many", "login"] as const) {
      rpc.mockResolvedValueOnce({ data: { ok: false, err }, error: null });
      await expect(requestPayment(49000)).rejects.toThrow(PAY_MSG[err]);
    }
    rpc.mockResolvedValueOnce({ data: null, error: { message: "x" } });
    await expect(requestPayment(49000)).rejects.toThrow(PAY_MSG.offline);
  });

  it("confirmed → the card is loaded from the server once", async () => {
    rows = [{ id: 7, status: "confirmed", ref: "K7M2QX" }];
    expect((await checkPaid())?.status).toBe("confirmed");
    expect(pullEnt).toHaveBeenCalledWith("u1");
    campus = true;
    await checkPaid();
    expect(pullEnt).toHaveBeenCalledTimes(1);
  });

  it("pending / rejected → nothing loaded", async () => {
    rows = [{ id: 8, status: "rejected", note: "Chưa nhận được tiền", ref: "K7M2QX" }];
    expect(await checkPaid()).toMatchObject({ status: "rejected", note: "Chưa nhận được tiền" });
    expect(pullEnt).not.toHaveBeenCalled();
  });
});
