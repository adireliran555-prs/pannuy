import { cn } from "@/lib/utils";
import { HTMLAttributes } from "react";

type BadgeVariant =
  | "success"
  | "warning"
  | "error"
  | "info"
  | "default"
  | "primary"
  | "coming-soon";

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  size?: "sm" | "md";
}

export default function Badge({
  variant = "default",
  size = "md",
  className,
  children,
  ...props
}: BadgeProps) {
  const variants: Record<BadgeVariant, string> = {
    success: "bg-success-light text-success border border-success/20",
    warning: "bg-warning-light text-warning border border-warning/20",
    error: "bg-danger-light text-danger border border-danger/20",
    info: "bg-[#EEF2F6] text-[#3B546E] border border-[#3B546E]/15",
    default: "bg-[#F3EEE7] text-text-muted border border-border",
    primary: "bg-primary-wash text-primary-dark border border-primary/30",
    "coming-soon": "bg-ink text-white border border-ink",
  };

  const sizes = {
    sm: "text-xs px-2 py-0.5 rounded-full",
    md: "text-sm px-3 py-1 rounded-full",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 font-semibold",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
