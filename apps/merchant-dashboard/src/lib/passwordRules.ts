/**
 * Client-side password policy — must stay identical to the rule the backend
 * enforces in `authValidation.js` (see `PASSWORD_PATTERN`) so a password this
 * form accepts is never bounced by the server, and vice-versa. Rule: at least
 * 8 characters, one lowercase letter, one uppercase letter, one special
 * character. Used by RegisterPage and ResetPasswordPage's new-password field.
 *
 * NOTE: the task brief specifies "special character"; the current backend
 * pattern is the slightly looser "digit OR special character" (`[^A-Za-z]`),
 * with a comment inviting the frontend to be stricter. This layers the
 * stricter symbol requirement — the safe direction (the form can only reject
 * more, never accept something the server would refuse).
 */
import { textIn } from "@/i18n/LocaleContext";
import type { Locale } from "@/i18n/LocaleContext";

export interface PasswordRule {
  id: string;
  /** Arabic helper text, shown while the requirement is unmet. */
  label: string;
  /** The same in English. */
  labelEn: string;
  test: (value: string) => boolean;
}

export const MIN_PASSWORD_LENGTH = 8;

export const PASSWORD_RULES: PasswordRule[] = [
  { id: "length", label: "8 حروف على الأقل", labelEn: "At least 8 characters", test: (v) => v.length >= MIN_PASSWORD_LENGTH },
  { id: "lower", label: "حرف صغير واحد على الأقل (a–z)", labelEn: "One lowercase letter (a–z)", test: (v) => /[a-z]/.test(v) },
  { id: "upper", label: "حرف كبير واحد على الأقل (A–Z)", labelEn: "One uppercase letter (A–Z)", test: (v) => /[A-Z]/.test(v) },
  {
    id: "special",
    label: "رمز خاص واحد على الأقل (‏!@#$%…)",
    labelEn: "One special character (!@#$%…)",
    test: (v) => /[^A-Za-z0-9]/.test(v),
  },
];

/** A rule's helper text in the dashboard's language. */
export function passwordRuleLabel(rule: PasswordRule, locale: Locale): string {
  return textIn({ en: rule.labelEn, ar: rule.label }, locale);
}

/** The rules `value` does not yet satisfy. Empty array ⇒ password is strong enough. */
export function unmetPasswordRules(value: string): PasswordRule[] {
  return PASSWORD_RULES.filter((rule) => !rule.test(value));
}

export function isPasswordStrong(value: string): boolean {
  return unmetPasswordRules(value).length === 0;
}
