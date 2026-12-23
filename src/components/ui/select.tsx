import { ChevronDown } from "lucide-react";
import type { SelectHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type SelectProps = SelectHTMLAttributes<HTMLSelectElement>;

export function Select({ className, children, ...props }: SelectProps) {
  return (
    <div className="relative w-full">
      <select
        className={cn(
          "min-h-[44px] w-full appearance-none rounded-md border border-hairline bg-surface-1 py-2 ps-3 pe-9 text-[16px] leading-[1.5] tracking-[-0.05px] text-ink transition-[border-color,background-color,color] duration-150 ease-out hover:border-hairline-strong focus-visible:border-hairline-strong aria-[invalid=true]:border-hairline-strong disabled:opacity-50",
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
        strokeWidth={1.75}
        aria-hidden="true"
      />
    </div>
  );
}
