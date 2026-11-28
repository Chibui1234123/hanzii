import { describe, expect, it } from "vitest";
import { mergeSnapshots } from "./merge";

describe("progress merge between two devices", () => {
  it("keeps the max points and unites the ledger", () => {
    const a = { "nh:pts": "40", "nh:ledger": JSON.stringify({ "checkin:1": 1, "duo:1:1:d": 1 }), "nh:lv": "1" };
    const b = { "nh:pts": "25", "nh:ledger": JSON.stringify({ "checkin:1": 1, "ms:cafe": 1 }), "nh:lv": "2" };
    const m = mergeSnapshots(a, b);
    expect(m["nh:pts"]).toBe("40");
    expect(Object.keys(JSON.parse(m["nh:ledger"]))).toEqual(["checkin:1", "duo:1:1:d", "ms:cafe"]);
    expect(m["nh:lv"]).toBe("2"); // newer copy wins for normal keys
  });

  it("unites stats days and badges", () => {
    const a = { "nh:stats": JSON.stringify({ days: ["2026-11-23"], badges: { first: "2026-11-23" }, greet: 2 }) };
    const b = { "nh:stats": JSON.stringify({ days: ["2026-11-24"], badges: { p100: "2026-11-24" }, greet: 1 }) };
    const s = JSON.parse(mergeSnapshots(a, b)["nh:stats"]);
    expect(s.days).toEqual(["2026-11-23", "2026-11-24"]);
    expect(Object.keys(s.badges)).toEqual(["first", "p100"]);
    expect(s.greet).toBe(2);
  });

  it("keeps keys present on only one side", () => {
    const m = mergeSnapshots({ "nh:gp": "x" }, { "nh:tix": "5" });
    expect(m).toMatchObject({ "nh:gp": "x", "nh:tix": "5" });
  });

  it("adds the points both devices earned since the last sync", () => {
    expect(mergeSnapshots({ "nh:pts": "67" }, { "nh:pts": "64" }, 57)["nh:pts"]).toBe("74");
    expect(mergeSnapshots({ "nh:pts": "57" }, { "nh:pts": "50" }, 57)["nh:pts"]).toBe("57"); // never goes down
    expect(mergeSnapshots({ "nh:pts": "30" }, { "nh:pts": "64" }, 57)["nh:pts"]).toBe("64"); // odd base → max
  });
});
