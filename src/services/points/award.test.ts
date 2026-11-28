/** Points queue → server `award()` (plan 22.2). */
import { beforeEach, describe, expect, it, vi } from "vitest";

const store = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
});

const rpc = vi.fn();
let rulesError: unknown = null;
let hvTotal = 0;
const from = (t: string) => ({
  select: () => ({
    limit: async () => ({ error: t === "award_rules" ? rulesError : null, data: [] }),
    eq: () => ({ maybeSingle: async () => ({ data: { total_points: hvTotal }, error: null }) }),
  }),
});
vi.mock("../supabase", () => ({ getSupabase: () => ({ rpc, from }) }));
vi.mock("../auth/store", () => ({ currentUser: () => ({ id: "u1" }) }));
const emitted: unknown[][] = [];
vi.mock("../hooks", () => ({ emitHook: (...a: unknown[]) => emitted.push(a), onHook: () => () => {} }));

const P = await import("./award");

beforeEach(() => {
  store.clear();
  rpc.mockReset();
  emitted.length = 0;
  rulesError = null;
  hvTotal = 0;
  P._reset();
});

describe("points queue", () => {
  it("before 006 (no rules table): legacy mode, nothing sent, queue dropped", async () => {
    rulesError = { code: "42P01" };
    P.queueAward("checkin:2026-11-30", 5, 1);
    await vi.waitFor(() => expect(P.loadQ()).toEqual([]));
    P.queueAward("lotus:2026-11-30", 2, 1); // known legacy: not even queued
    expect(P.loadQ()).toEqual([]);
    expect(rpc).not.toHaveBeenCalled();
    expect(P.serverPoints()).toBe(false);
  });

  it("sends in order, then shows the server total", async () => {
    rpc.mockResolvedValue({ data: { ok: true }, error: null });
    hvTotal = 42;
    P.queueAward("checkin:2026-11-30", 5, 1);
    P.queueAward("gt:done:3", 20, 2);
    await vi.waitFor(() => expect(P.loadQ()).toEqual([]));
    await P.flushAwards();
    expect(rpc.mock.calls.map((c) => c[1].p_key)).toEqual(["checkin:2026-11-30", "gt:done:3"]);
    expect(rpc.mock.calls[1][1]).toMatchObject({ p_base: 20, p_mul: 2 });
    await vi.waitFor(() => expect(emitted).toContainEqual(["pointsTotal", 42]));
  });

  it("a refused award is dropped and the (lower) server total wins", async () => {
    rpc.mockResolvedValue({ data: { ok: false, err: "rule" }, error: null });
    hvTotal = 10;
    P.queueAward("free:points", 999, 1);
    await vi.waitFor(() => expect(emitted).toContainEqual(["pointsTotal", 10]));
    expect(P.loadQ()).toEqual([]);
  });

  it("offline: the queue is kept for later", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "fetch" } });
    P.queueAward("lotus:2026-11-30", 2, 1);
    await vi.waitFor(() => expect(rpc).toHaveBeenCalled());
    await new Promise((r) => setTimeout(r, 10));
    expect(P.loadQ()).toEqual([{ k: "lotus:2026-11-30", b: 2, m: 1 }]);
    expect(emitted).toEqual([]);
  });

  it("the same key is queued once", () => {
    rpc.mockReturnValue(new Promise(() => {})); // never answers
    P.queueAward("fb:2026-11-30", 3, 1);
    P.queueAward("fb:2026-11-30", 3, 1);
    expect(P.loadQ().length).toBe(1);
  });
});
