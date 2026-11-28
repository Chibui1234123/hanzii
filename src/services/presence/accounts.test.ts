import { beforeEach, describe, expect, it } from "vitest";
import { usePresence } from "@/stores/presence";
import { mkPlayer } from "@/types/player";
import { routePeer, dropPeer, resetAccounts, shadow } from "./accounts";

const peer = (id: string, u: string) => ({ peer: id, presence: { u, x: 1, y: 1 } });
const others = () => usePresence.getState().others;
const put = (id: string, u: string, joined = true) => {
  const r = routePeer(peer(id, u), joined, "me");
  if (r && !r.into.has(id)) r.into.set(id, mkPlayer({ n: id, x: 1, y: 1 }));
  return r;
};

describe("one avatar per account", () => {
  beforeEach(() => {
    others().clear();
    resetAccounts();
  });

  it("shows only the newest device of an account", () => {
    put("laptop", "A");
    const r = put("phone", "A");
    expect(r?.quiet).toBe(true);
    expect([...others().keys()]).toEqual(["phone"]);
    expect([...shadow.keys()]).toEqual(["laptop"]);
    expect(put("laptop", "A", false)?.into).toBe(shadow); // older device's updates stay hidden
  });

  it("promotes the other device silently when the shown one leaves", () => {
    put("laptop", "A");
    put("phone", "A");
    expect(dropPeer("phone")).toBe(false);
    expect([...others().keys()]).toEqual(["laptop"]);
    expect(dropPeer("laptop")).toBe(true); // now the account is gone
    expect(others().size).toBe(0);
  });

  it("a hidden device leaving changes nothing visible", () => {
    put("laptop", "A");
    put("phone", "A");
    expect(dropPeer("laptop")).toBe(false);
    expect([...others().keys()]).toEqual(["phone"]);
  });

  it("ignores my own account on another device and keeps other accounts apart", () => {
    expect(put("myphone", "me")).toBeNull();
    put("x", "A");
    put("y", "B");
    expect(others().size).toBe(2);
  });
});
