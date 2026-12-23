import { describe, expect, it } from "vitest";
import {
  DICTIONARIES,
  getLocaleDirection,
  LOCALE_META,
  resolveLocale,
  SUPPORTED_LOCALES,
} from "@/i18n";

function collectLeafEntries(
  obj: Record<string, unknown>,
  prefix = "",
): Array<[string, string]> {
  const entries: Array<[string, string]> = [];
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "object" && value !== null) {
      entries.push(
        ...collectLeafEntries(value as Record<string, unknown>, path),
      );
    } else {
      entries.push([path, typeof value === "string" ? value : ""]);
    }
  }
  return entries;
}

describe("i18n configuration and RTL mapping", () => {
  it("registers all 6 supported locales with metadata", () => {
    expect(SUPPORTED_LOCALES).toEqual(["en", "ar", "fr", "es", "ja", "de"]);
    for (const locale of SUPPORTED_LOCALES) {
      expect(LOCALE_META[locale].code).toBe(locale);
      expect(LOCALE_META[locale].nativeName.trim().length).toBeGreaterThan(0);
    }
  });

  it("maps Arabic to RTL and all other locales to LTR", () => {
    expect(getLocaleDirection("ar")).toBe("rtl");
    expect(getLocaleDirection("en")).toBe("ltr");
    expect(getLocaleDirection("fr")).toBe("ltr");
    expect(getLocaleDirection("es")).toBe("ltr");
    expect(getLocaleDirection("ja")).toBe("ltr");
    expect(getLocaleDirection("de")).toBe("ltr");
  });

  it("resolves exact, regional, and unknown locale inputs safely", () => {
    expect(resolveLocale("ar")).toBe("ar");
    expect(resolveLocale("FR-ca")).toBe("fr");
    expect(resolveLocale("ja_JP")).toBe("ja");
    expect(resolveLocale("unknown")).toBe("en");
    expect(resolveLocale(undefined)).toBe("en");
    expect(resolveLocale("")).toBe("en");
  });
});

describe("Dictionary completeness across all 6 languages", () => {
  const englishEntries = collectLeafEntries(
    DICTIONARIES.en as unknown as Record<string, unknown>,
  );
  const englishKeys = englishEntries.map(([key]) => key).sort();

  for (const locale of SUPPORTED_LOCALES) {
    it(`contains all keys with non-empty strings for "${locale}"`, () => {
      const entries = collectLeafEntries(
        DICTIONARIES[locale] as unknown as Record<string, unknown>,
      );
      const keys = entries.map(([key]) => key).sort();
      expect(keys).toEqual(englishKeys);

      for (const [key, value] of entries) {
        expect(value.trim().length, `Missing value for ${locale}.${key}`).toBeGreaterThan(0);
      }
    });
  }
});
