import type { TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement>;

export function Textarea({ className, ...props }: TextareaProps) {
  return (
    <textarea
      className={cn(
        "min-h-[120px] w-full resize-y rounded-md border border-hairline bg-surface-1 px-3 py-2.5 text-[16px] leading-[1.5] tracking-[-0.05px] text-ink placeholder:text-ink-tertiary transition-colors hover:border-hairline-strong focus-visible:border-hairline-strong aria-[invalid=true]:border-hairline-strong disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}
