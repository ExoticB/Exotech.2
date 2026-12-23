"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  isValidTheme,
  THEME_COOKIE_NAME,
  THEME_STORAGE_KEY,
  type ResolvedTheme,
  type ThemePreference,
} from "@/i18n/config";

interface ThemeContextValue {
  theme: ThemePreference;
  resolvedTheme: ResolvedTheme;
  setTheme: (next: ThemePreference) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function resolveSystemTheme(): ResolvedTheme {
  if (typeof window === "undefined") return "dark";
  return window.matchMedia("(prefers-color-scheme: light)").matches
    ? "light"
    : "dark";
}

function applyThemeToDom(resolved: ResolvedTheme) {
  document.documentElement.dataset.theme = resolved;
}

export function ThemeProvider({
  initialTheme = "dark",
  children,
}: {
  initialTheme?: ThemePreference;
  children: React.ReactNode;
}) {
  const [theme, setThemeState] = useState<ThemePreference>(initialTheme);
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>(
    initialTheme === "light" ? "light" : "dark",
  );

  // Sync with persisted localStorage on mount if present
  useEffect(() => {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    const activePref: ThemePreference = isValidTheme(stored)
      ? stored
      : initialTheme;
    const nextResolved: ResolvedTheme =
      activePref === "system" ? resolveSystemTheme() : activePref;

    setThemeState(activePref);
    setResolvedTheme(nextResolved);
    applyThemeToDom(nextResolved);
    document.cookie = `${THEME_COOKIE_NAME}=${activePref}; path=/; max-age=31536000; samesite=lax`;
  }, [initialTheme]);

  // Listen to OS preference when theme === "system"
  useEffect(() => {
    if (theme !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: light)");
    const handleChange = () => {
      const next: ResolvedTheme = media.matches ? "light" : "dark";
      setResolvedTheme(next);
      applyThemeToDom(next);
    };
    handleChange();
    media.addEventListener("change", handleChange);
    return () => media.removeEventListener("change", handleChange);
  }, [theme]);

  const setTheme = useCallback((next: ThemePreference) => {
    const nextResolved: ResolvedTheme =
      next === "system" ? resolveSystemTheme() : next;
    setThemeState(next);
    setResolvedTheme(nextResolved);
    applyThemeToDom(nextResolved);
    window.localStorage.setItem(THEME_STORAGE_KEY, next);
    document.cookie = `${THEME_COOKIE_NAME}=${next}; path=/; max-age=31536000; samesite=lax`;
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(resolvedTheme === "dark" ? "light" : "dark");
  }, [resolvedTheme, setTheme]);

  return (
    <ThemeContext.Provider
      value={{ theme, resolvedTheme, setTheme, toggleTheme }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within ThemeProvider");
  }
  return ctx;
}
