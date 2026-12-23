import { cookies } from "next/headers";
import {
  DEFAULT_LOCALE,
  isValidTheme,
  LOCALE_COOKIE_NAME,
  resolveLocale,
  THEME_COOKIE_NAME,
  type Locale,
  type ThemePreference,
} from "@/i18n/config";

export async function getServerLocale(): Promise<Locale> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(LOCALE_COOKIE_NAME)?.value;
  return raw ? resolveLocale(raw) : DEFAULT_LOCALE;
}

export async function getServerTheme(): Promise<ThemePreference> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(THEME_COOKIE_NAME)?.value;
  return isValidTheme(raw) ? raw : "dark";
}
