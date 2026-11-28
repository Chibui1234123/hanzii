import { describe, expect, it } from "vitest";
import { checkEmail, checkPassword, checkUsername } from "./validate";

describe("account field rules (same as 001_accounts_hv.sql)", () => {
  it("username: 3–20 chars, no @, no edge spaces, Vietnamese allowed", () => {
    expect(checkUsername("Lan Anh")).toBe("");
    expect(checkUsername("Nguyễn Thị Hà")).toBe("");
    expect(checkUsername("ab")).not.toBe("");
    expect(checkUsername("a".repeat(21))).not.toBe("");
    expect(checkUsername("lan@anh")).not.toBe("");
  });

  it("email and password", () => {
    expect(checkEmail("ban@email.com")).toBe("");
    expect(checkEmail("ban@email")).not.toBe("");
    expect(checkPassword("12345")).not.toBe("");
    expect(checkPassword("123456")).toBe("");
  });
});
