"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  DEFAULT_LOCALE,
  getLocaleDirection,
  LOCALE_COOKIE_NAME,
  LOCALE_STORAGE_KEY,
  type Direction,
  type Locale,
} from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n";

interface LocaleContextValue {
  locale: Locale;
  dir: Direction;
  dict: Dictionary;
  setLocale: (next: Locale) => void;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

function applyLocaleToDom(locale: Locale) {
  const dir = getLocaleDirection(locale);
  document.documentElement.lang = locale;
  document.documentElement.dir = dir;
}

export function LocaleProvider({
  initialLocale = DEFAULT_LOCALE,
  children,
}: {
  initialLocale?: Locale;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  useEffect(() => {
    applyLocaleToDom(locale);
  }, [locale]);

  const setLocale = useCallback(
    (next: Locale) => {
      if (next === locale) return;
      setLocaleState(next);
      applyLocaleToDom(next);
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
      document.cookie = `${LOCALE_COOKIE_NAME}=${next}; path=/; max-age=31536000; samesite=lax`;
      router.refresh();
    },
    [locale, router],
  );

  const dir = getLocaleDirection(locale);
  const dict = getDictionary(locale);

  return (
    <LocaleContext.Provider value={{ locale, dir, dict, setLocale }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    throw new Error("useLocale must be used within LocaleProvider");
  }
  return ctx;
}
