import { passwordPolicyHint, validatePassword, type PasswordPolicyLanguage } from "@/lib/password-policy";

export function PasswordPolicyHint({ password, lang }: { password: string; lang: PasswordPolicyLanguage }) {
  const result = password ? validatePassword(password) : null;

  return (
    <div className="mt-1 space-y-0.5 text-[11px]" aria-live="polite">
      <p className="text-muted-foreground">{passwordPolicyHint(lang)}</p>
      {result && !result.ok && <p className="text-destructive">{result.message[lang]}</p>}
    </div>
  );
}
