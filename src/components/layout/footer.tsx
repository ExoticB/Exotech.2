"use client";

import Link from "next/link";
import { useLocale } from "@/components/providers/locale-provider";

export function Footer() {
  const { dict } = useLocale();

  return (
    <footer className="border-t border-hairline bg-canvas px-6 py-16 text-[12px] leading-[1.4] text-ink-subtle md:px-8">
      <div className="mx-auto flex max-w-[1280px] flex-col justify-between gap-8 md:flex-row md:items-center">
        <div className="flex flex-wrap items-center gap-2.5 text-ink">
          <span className="font-medium">ExoTech</span>
          <span className="text-ink-tertiary">{dict.footer.tagline}</span>
        </div>

        <div className="flex flex-wrap items-center gap-6">
          <Link
            href="/admin/sandboxes"
            className="transition-colors hover:text-ink"
          >
            {dict.footer.sandboxes}
          </Link>
          <Link
            href="/request-demo"
            className="transition-colors hover:text-ink"
          >
            {dict.footer.requestDemo}
          </Link>
          <span dir="ltr" className="font-mono text-[12px] text-ink-tertiary tabular-nums">
            v0.1.0
          </span>
        </div>
      </div>
    </footer>
  );
}
