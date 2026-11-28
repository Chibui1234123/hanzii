import { describe, expect, it } from "vitest";
import { AL, checkDigits, devCheck, devMake, fnv1a } from "./dev-codes";

/** Same arithmetic as `nh_check` in supabase/migrations/003_codes.sql. */
function sqlStyle(salt: string, body: string): string {
  let h = 2166136261n;
  for (const ch of salt + "|" + body) {
    h = (h ^ BigInt(ch.codePointAt(0)!)) & 4294967295n;
    h = (h * 16777619n) % 4294967296n;
  }
  let o = "";
  for (let i = 0; i < 4; i++) {
    o += AL[Number(h % 32n)];
    h = h / 32n;
  }
  return o;
}

describe("activation code check digits", () => {
  it("app hash equals the SQL hash", () => {
    for (const body of ["NHK-ABCDEF", "NHW-26123199", "NHK-Z9Z9Z9"]) {
      expect(checkDigits(body, "salt-é-test")).toBe(sqlStyle("salt-é-test", body));
    }
    expect(fnv1a("")).toBe(0x811c9dc5);
  });

  it("dev codes round-trip and reject tampering", () => {
    const k = devMake("campus");
    expect(devCheck(k)).toEqual({ kind: "campus" });
    const bad = k.slice(0, -1) + (k.endsWith("A") ? "B" : "A");
    expect(() => devCheck(bad)).toThrow(/Mã chưa đúng/);
    expect(devCheck(devMake("web")).kind).toBe("web");
  });
});
