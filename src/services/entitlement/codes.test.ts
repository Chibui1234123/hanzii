/** redeem answers from the server (005_roles.sql) → learner messages. */
import { describe, expect, it, vi } from "vitest";

const rpc = vi.fn();
vi.mock("../supabase", () => ({ getSupabase: () => ({ rpc }) }));

const { activate, MSG } = await import("./codes");

describe("activate() with single-use codes", () => {
  it("code used by another account", async () => {
    rpc.mockResolvedValueOnce({ data: { ok: false, err: "used" }, error: null });
    await expect(activate("NHK-ABCDEF-GHJK")).rejects.toThrow(MSG.used);
  });

  it("not logged in", async () => {
    rpc.mockResolvedValueOnce({ data: { ok: false, err: "login" }, error: null });
    await expect(activate("NHK-ABCDEF-GHJK")).rejects.toThrow(MSG.login);
  });

  it("wrong code / server down", async () => {
    rpc.mockResolvedValueOnce({ data: { ok: false, err: "bad" }, error: null });
    await expect(activate("NHK-ABCDEF-GHJK")).rejects.toThrow(MSG.bad);
    rpc.mockResolvedValueOnce({ data: null, error: { code: "500", message: "x" } });
    await expect(activate("NHK-ABCDEF-GHJK")).rejects.toThrow(MSG.offline);
  });
});
