"use client";

import { ChevronDown, Globe } from "lucide-react";
import { useLocale } from "@/components/providers/locale-provider";
import {
  LOCALE_META,
  SUPPORTED_LOCALES,
  type Locale,
} from "@/i18n/config";

export function LanguageSwitcher() {
  const { locale, dict, setLocale } = useLocale();

  return (
    <div className="relative inline-flex items-center">
      <Globe
        className="pointer-events-none absolute start-2.5 h-3.5 w-3.5 text-ink-subtle"
        strokeWidth={1.75}
        aria-hidden="true"
      />
      <select
        value={locale}
        onChange={(event) => setLocale(event.target.value as Locale)}
        aria-label={dict.nav.languageLabel}
        className="h-9 appearance-none rounded-md border border-hairline bg-surface-1 ps-7 pe-6 text-[12px] font-medium text-ink-muted transition-[background-color,border-color,color] duration-150 ease-out hover:border-hairline-strong hover:bg-surface-2 hover:text-ink cursor-pointer"
      >
        {SUPPORTED_LOCALES.map((code) => {
          const meta = LOCALE_META[code];
          return (
            <option key={code} value={code}>
              {meta.label} · {meta.nativeName}
            </option>
          );
        })}
      </select>
      <ChevronDown
        className="pointer-events-none absolute end-2 h-3 w-3 text-ink-subtle"
        strokeWidth={1.75}
        aria-hidden="true"
      />
    </div>
  );
}
