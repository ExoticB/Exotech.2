import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type InputProps = InputHTMLAttributes<HTMLInputElement>;

export function Input({ className, type = "text", ...props }: InputProps) {
  return (
    <input
      type={type}
      className={cn(
        "min-h-[44px] w-full rounded-md border border-hairline bg-surface-1 px-3 py-2 text-[16px] leading-[1.5] tracking-[-0.05px] text-ink placeholder:text-ink-tertiary transition-colors hover:border-hairline-strong focus-visible:border-hairline-strong aria-[invalid=true]:border-hairline-strong disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}
