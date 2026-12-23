import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  level?: 1 | 2;
  variant?: "default" | "screenshot";
}

export function Card({
  className,
  level = 1,
  variant = "default",
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        "et-surface-edge p-6 text-ink",
        variant === "screenshot" ? "rounded-xl" : "rounded-lg",
        level === 2
          ? "bg-surface-2 border border-hairline-strong"
          : "bg-surface-1 border border-hairline",
        className,
      )}
      {...props}
    />
  );
}
