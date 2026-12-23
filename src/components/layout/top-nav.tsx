"use client";

import Link from "next/link";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { useLocale } from "@/components/providers/locale-provider";
import { Button } from "@/components/ui/button";

export function TopNav() {
  const { dict } = useLocale();

  return (
    <header className="sticky top-0 z-40 h-14 w-full border-b border-hairline bg-canvas">
      <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between gap-3 px-4 sm:px-6 md:px-8">
        <Link
          href="/"
          className="inline-flex shrink-0 items-center gap-2.5 text-[15px] font-medium tracking-[-0.02em] text-ink"
        >
          <span
            className="inline-flex h-5 w-5 items-center justify-center rounded-xs bg-primary"
            aria-hidden="true"
          >
            <svg
              width="12"
              height="12"
              viewBox="0 0 12 12"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M2 3H10M2 6H7.5M2 9H10"
                stroke="#ffffff"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span>ExoTech</span>
        </Link>

        <nav
          aria-label="Primary"
          className="hidden items-center gap-6 text-[14px] text-ink-subtle lg:flex"
        >
          <Link
            href="/#work"
            className="transition-colors hover:text-ink"
          >
            {dict.nav.capabilities}
          </Link>
          <Link
            href="/admin/sandboxes"
            className="transition-colors hover:text-ink"
          >
            {dict.nav.sandboxes}
          </Link>
          <Link
            href="/request-demo"
            className="transition-colors hover:text-ink"
          >
            {dict.nav.demoIntake}
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <ThemeToggle />
          <Button
            variant="secondary"
            asChild
            className="hidden sm:inline-flex"
          >
            <Link href="/admin/sandboxes">{dict.nav.admin}</Link>
          </Button>
          <Button variant="primary" asChild>
            <Link href="/request-demo">{dict.nav.requestDemo}</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
