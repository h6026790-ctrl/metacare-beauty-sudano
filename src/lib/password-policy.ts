import { z } from "zod";

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

export type PasswordPolicyLanguage = "ar" | "en";
export type PasswordPolicyFailureCode = "too_short" | "too_long" | "too_common" | "repeated_character";

type BilingualMessage = Record<PasswordPolicyLanguage, string>;

export const PASSWORD_POLICY_MESSAGES: Record<PasswordPolicyFailureCode, BilingualMessage> = {
  too_short: {
    ar: "كلمة المرور يجب ألا تقل عن 8 أحرف",
    en: "Password must be at least 8 characters",
  },
  too_long: {
    ar: "كلمة المرور يجب ألا تتجاوز 128 حرفاً",
    en: "Password must be no more than 128 characters",
  },
  too_common: {
    ar: "كلمة المرور شائعة وضعيفة جداً، اختاري كلمة مختلفة",
    en: "This password is too common and weak, please choose a different one",
  },
  repeated_character: {
    ar: "كلمة المرور ضعيفة جداً، اختاري كلمة مختلفة",
    en: "This password is too weak, please choose a different one",
  },
};

// Deliberately do not trim passwords: whitespace is part of the entered value.
const COMMON_PASSWORDS = new Set([
  "12345678", "123456789", "1234567890", "0123456789", "87654321",
  "98765432", "11111111", "00000000", "12341234", "11223344",
  "1q2w3e4r", "qwertyui", "qwerty123", "password", "password1",
  "pass1234", "abc12345", "abcd1234", "1234abcd", "admin123",
  "admin1234", "welcome1", "iloveyou", "metacare", "metacare123",
  "123123123", "12121212", "12344321", "11112222", "01234567",
  "10293847", "q1w2e3r4", "qwerty12", "qwertyuiop", "asdfghjk",
  "asdf1234", "zxcvbnm1", "abc123456", "abcdefgh", "a1234567",
  "password12", "password123", "passw0rd", "p@ssw0rd", "welcome123",
  "letmein123", "iloveyou1", "sunshine1", "football1", "metacare1",
]);

export type PasswordValidationResult =
  | { ok: true }
  | { ok: false; code: PasswordPolicyFailureCode; message: BilingualMessage };

export function validatePassword(password: string): PasswordValidationResult {
  let code: PasswordPolicyFailureCode | null = null;

  if (password.length < PASSWORD_MIN_LENGTH) code = "too_short";
  else if (password.length > PASSWORD_MAX_LENGTH) code = "too_long";
  else if (COMMON_PASSWORDS.has(password.toLowerCase())) code = "too_common";
  else if (new Set(Array.from(password)).size === 1) code = "repeated_character";

  return code ? { ok: false, code, message: PASSWORD_POLICY_MESSAGES[code] } : { ok: true };
}

export const passwordSchema = z.string().superRefine((password, ctx) => {
  const result = validatePassword(password);
  if (!result.ok) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: `${result.message.ar} / ${result.message.en}`,
    });
  }
});

export function passwordPolicyHint(lang: PasswordPolicyLanguage): string {
  return lang === "ar"
    ? "8 أحرف على الأقل، وليست من الكلمات الشائعة"
    : "At least 8 characters, and not a common password";
}

export function getWeakPasswordAuthMessage(error: unknown): string | null {
  const authError = error as { code?: unknown; message?: unknown } | null;
  const rawMessage = typeof authError?.message === "string" ? authError.message : "";
  if (authError?.code !== "weak_password" && !/weak_password|known to be weak and easy to guess/i.test(rawMessage)) {
    return null;
  }
  const message = PASSWORD_POLICY_MESSAGES.too_common;
  return `${message.ar} / ${message.en}`;
}
