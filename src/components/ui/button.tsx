import { Slot } from "@radix-ui/react-slot";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "secondary" | "tertiary" | "inverse";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-primary text-on-primary hover:bg-primary-hover active:bg-primary-focus border border-transparent",
  secondary:
    "bg-surface-1 text-ink hover:bg-surface-2 border border-hairline hover:border-hairline-strong",
  tertiary:
    "bg-canvas text-ink hover:bg-surface-1 border border-transparent",
  inverse:
    "bg-inverse-canvas text-inverse-ink hover:bg-inverse-surface-1 border border-transparent",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  asChild?: boolean;
}

export function Button({
  className,
  variant = "primary",
  asChild = false,
  type = "button",
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      type={asChild ? undefined : type}
      className={cn(
        "inline-flex min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-md px-[14px] py-[8px] text-[14px] font-medium leading-[1.2] transition-[background-color,border-color,color,transform] duration-150 ease-out active:scale-[0.97] cursor-pointer disabled:pointer-events-none disabled:opacity-50 disabled:active:scale-100",
        VARIANT_CLASSES[variant],
        className,
      )}
      {...props}
    />
  );
}
