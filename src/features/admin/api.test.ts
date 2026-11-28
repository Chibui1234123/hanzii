/** Admin calls → server functions and messages (plan 22.5). */
import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.fn();
vi.mock("@/services/supabase", () => ({ getSupabase: () => ({ rpc }) }));
const A = await import("./api");

beforeEach(() => rpc.mockReset());

describe("admin api", () => {
  it("confirm by bank code: trimmed, upper-case", async () => {
    rpc.mockResolvedValue({ data: { ok: true }, error: null });
    await A.adminConfirmRef(" k7m2qx ", 49000);
    expect(rpc).toHaveBeenCalledWith("admin_confirm_ref", { p_ref: "K7M2QX", p_amount: 49000 });
  });

  it("server answers become clear messages", async () => {
    rpc.mockResolvedValueOnce({ data: { ok: false, err: "ambiguous" }, error: null });
    await expect(A.adminConfirmRef("K7M2QX", 1)).rejects.toThrow(A.ADMIN_MSG.ambiguous);
    rpc.mockResolvedValueOnce({ data: null, error: { message: "not admin" } });
    await expect(A.adminConfirm(1)).rejects.toThrow(A.ADMIN_MSG["not admin"]);
    rpc.mockResolvedValueOnce({ data: null, error: { message: "not admin" } });
    await expect(A.adminPayments("pending")).rejects.toThrow(A.ADMIN_MSG["not admin"]);
  });

  it("lists payments and rejects with a note", async () => {
    rpc.mockResolvedValueOnce({ data: [{ id: 1, ref: "K7M2QX", status: "pending" }], error: null });
    expect(await A.adminPayments("pending")).toHaveLength(1);
    rpc.mockResolvedValueOnce({ data: { ok: true }, error: null });
    await A.adminReject(1, "Chưa nhận được tiền");
    expect(rpc).toHaveBeenLastCalledWith("admin_reject", { p_id: 1, p_note: "Chưa nhận được tiền" });
  });
});
