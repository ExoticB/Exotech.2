export const SUPPORTED_LOCALES = [
  "en",
  "ar",
  "fr",
  "es",
  "ja",
  "de",
] as const;

export type Locale = (typeof SUPPORTED_LOCALES)[number];
export type Direction = "ltr" | "rtl";
export type ThemePreference = "dark" | "light" | "system";
export type ResolvedTheme = "dark" | "light";

export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE_NAME = "et_locale";
export const THEME_COOKIE_NAME = "et_theme";
export const THEME_STORAGE_KEY = "et_theme";
export const LOCALE_STORAGE_KEY = "et_locale";

export interface LocaleMeta {
  code: Locale;
  label: string;
  nativeName: string;
  dir: Direction;
}

export const LOCALE_META: Record<Locale, LocaleMeta> = {
  en: { code: "en", label: "EN", nativeName: "English", dir: "ltr" },
  ar: { code: "ar", label: "AR", nativeName: "العربية", dir: "rtl" },
  fr: { code: "fr", label: "FR", nativeName: "Français", dir: "ltr" },
  es: { code: "es", label: "ES", nativeName: "Español", dir: "ltr" },
  ja: { code: "ja", label: "JA", nativeName: "日本語", dir: "ltr" },
  de: { code: "de", label: "DE", nativeName: "Deutsch", dir: "ltr" },
};

export function isValidLocale(value: unknown): value is Locale {
  return (
    typeof value === "string" &&
    (SUPPORTED_LOCALES as readonly string[]).includes(value)
  );
}

export function resolveLocale(raw?: string | null): Locale {
  if (!raw) return DEFAULT_LOCALE;
  const normalized = raw.trim().toLowerCase();
  if (isValidLocale(normalized)) return normalized;
  const base = normalized.split(/[-_]/)[0];
  return isValidLocale(base) ? base : DEFAULT_LOCALE;
}

export function getLocaleDirection(locale: Locale): Direction {
  return LOCALE_META[locale].dir;
}

export function isValidTheme(value: unknown): value is ThemePreference {
  return value === "dark" || value === "light" || value === "system";
}
