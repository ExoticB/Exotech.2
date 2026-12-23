"use client";

import { Moon, Sun } from "lucide-react";
import { useLocale } from "@/components/providers/locale-provider";
import { useTheme } from "@/components/providers/theme-provider";

export function ThemeToggle() {
  const { resolvedTheme, toggleTheme } = useTheme();
  const { dict } = useLocale();
  const isDark = resolvedTheme === "dark";
  const label = isDark ? dict.nav.switchToLight : dict.nav.switchToDark;

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-hairline bg-surface-1 text-ink-subtle transition-[background-color,border-color,color,transform] duration-150 ease-out hover:border-hairline-strong hover:bg-surface-2 hover:text-ink active:scale-[0.97] cursor-pointer"
    >
      {isDark ? (
        <Sun className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
      )}
    </button>
  );
}
