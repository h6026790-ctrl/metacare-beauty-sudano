import { describe, expect, it } from "vitest";
import {
  getWeakPasswordAuthMessage,
  passwordSchema,
  validatePassword,
} from "@/lib/password-policy";

describe("shared password policy", () => {
  it("rejects passwords shorter than 8 characters", () => {
    expect(validatePassword("Abcd123")).toMatchObject({ ok: false, code: "too_short" });
  });

  it("keeps the existing 128-character maximum", () => {
    expect(validatePassword("a".repeat(129))).toMatchObject({ ok: false, code: "too_long" });
    expect(validatePassword(`${"a".repeat(127)}b`).ok).toBe(true);
  });

  it("rejects every required common password case-insensitively", () => {
    const required = [
      "12345678", "123456789", "1234567890", "0123456789", "87654321",
      "98765432", "11111111", "00000000", "12341234", "11223344",
      "1q2w3e4r", "qwertyui", "qwerty123", "password", "password1",
      "pass1234", "abc12345", "abcd1234", "1234abcd", "admin123",
      "admin1234", "welcome1", "iloveyou", "metacare", "metacare123",
    ];
    for (const password of required) {
      expect(validatePassword(password)).toMatchObject({ ok: false, code: "too_common" });
      expect(validatePassword(password.toUpperCase())).toMatchObject({ ok: false, code: "too_common" });
    }
  });

  it("does not trim before checking the common-password blocklist", () => {
    expect(validatePassword(" password").ok).toBe(true);
  });

  it("rejects a password made from one repeated character", () => {
    expect(validatePassword("aaaaaaaa")).toMatchObject({ ok: false, code: "repeated_character" });
    expect(validatePassword("%%%%%%%%")).toMatchObject({ ok: false, code: "repeated_character" });
  });

  it("accepts reasonable passwords without character-class requirements", () => {
    expect(validatePassword("سحابةنيليةهادئة").ok).toBe(true);
    expect(validatePassword("correct-horse").ok).toBe(true);
  });

  it("uses the same policy in the server input schema", () => {
    expect(passwordSchema.safeParse("password").success).toBe(false);
    expect(passwordSchema.safeParse("correct-horse").success).toBe(true);
  });

  it("maps Auth weak-password responses to the common-password failure", () => {
    expect(getWeakPasswordAuthMessage({ code: "weak_password" })).toContain("too common and weak");
    expect(getWeakPasswordAuthMessage({ message: "Password is known to be weak and easy to guess, please choose a different one" })).toContain("شائعة وضعيفة");
    expect(getWeakPasswordAuthMessage({ code: "other_error" })).toBeNull();
  });
});
