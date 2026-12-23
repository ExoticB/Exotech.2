import {
  DEFAULT_LOCALE,
  getLocaleDirection,
  isValidLocale,
  LOCALE_META,
  resolveLocale,
  SUPPORTED_LOCALES,
  type Direction,
  type Locale,
  type LocaleMeta,
} from "@/i18n/config";
import { ar } from "@/i18n/dictionaries/ar";
import { de } from "@/i18n/dictionaries/de";
import { en } from "@/i18n/dictionaries/en";
import { es } from "@/i18n/dictionaries/es";
import { fr } from "@/i18n/dictionaries/fr";
import { ja } from "@/i18n/dictionaries/ja";
import type { Dictionary } from "@/i18n/types";

export const DICTIONARIES: Record<Locale, Dictionary> = {
  en,
  ar,
  fr,
  es,
  ja,
  de,
};

export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale] ?? DICTIONARIES[DEFAULT_LOCALE];
}

export {
  DEFAULT_LOCALE,
  getLocaleDirection,
  isValidLocale,
  LOCALE_META,
  resolveLocale,
  SUPPORTED_LOCALES,
  type Dictionary,
  type Direction,
  type Locale,
  type LocaleMeta,
};
