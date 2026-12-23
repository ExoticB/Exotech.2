import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export interface StatusBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: "neutral" | "success";
}

export function StatusBadge({
  className,
  tone = "neutral",
  children,
  ...props
}: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-pill border border-hairline bg-surface-2 px-2 py-0.5 text-[12px] leading-[1.4] text-ink-muted",
        className,
      )}
      {...props}
    >
      {tone === "success" ? (
        <span
          className="h-1.5 w-1.5 rounded-full bg-semantic-success"
          aria-hidden="true"
        />
      ) : null}
      {children}
    </span>
  );
}
