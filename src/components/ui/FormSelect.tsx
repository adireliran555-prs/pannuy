"use client";

import { useId, useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface FormSelectOption {
  value: string;
  label: string;
}

interface FormSelectProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  options: FormSelectOption[];
  placeholder?: string;
  error?: string;
  className?: string;
  variant?: "boxed" | "ghost";
}

export default function FormSelect({
  label,
  value,
  onChange,
  options,
  placeholder = "בחרו",
  error,
  className,
  variant = "boxed",
}: FormSelectProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const ghost = variant === "ghost";

  const selected = options.find((o) => o.value === value);

  // Arrow keys move through the options; Home/End jump to the edges.
  const onListKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    const items = Array.from(
      e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="option"]')
    );
    if (items.length === 0) return;
    const current = items.indexOf(document.activeElement as HTMLButtonElement);
    const next =
      e.key === "Home"
        ? 0
        : e.key === "End"
          ? items.length - 1
          : e.key === "ArrowDown"
            ? (current + 1) % items.length
            : (current - 1 + items.length) % items.length;
    items[next].focus();
  };

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
    <div className={cn("relative", ghost ? "space-y-1" : "space-y-1.5", className)}>
      {label && (
        <label
          id={`${id}-label`}
          className={cn(
            "block",
            ghost
              ? "text-xs font-medium text-text-muted"
              : "text-sm font-semibold text-text-main"
          )}
        >
          {label}
        </label>
      )}
      <Popover.Trigger asChild>
      <button
        type="button"
        aria-labelledby={label ? `${id}-label` : undefined}
        aria-label={label ? undefined : placeholder}
        aria-haspopup="listbox"
        data-no-press
        className={cn(
          "flex w-full items-center justify-between gap-2 text-start",
          ghost
            ? "border-0 bg-transparent px-0 py-1.5 text-lg font-medium focus:outline-none"
            : cn(
                "h-12 rounded-xl border bg-white px-4 text-base transition-[border-color,box-shadow] duration-200",
                "border-border-strong/70 hover:border-border-strong focus:outline-none focus-visible:border-primary-strong focus-visible:ring-4 focus-visible:ring-primary/15",
                open && "border-primary-strong ring-4 ring-primary/15",
                error && "border-danger"
              ),
          selected ? "text-text-main" : "text-text-muted"
        )}
      >
        <span className="truncate">{selected ? selected.label : placeholder}</span>
        <ChevronDown
          className={cn(
            "shrink-0 text-text-muted transition-transform duration-200",
            ghost ? "h-4 w-4" : "h-5 w-5",
            open && "rotate-180"
          )}
        />
      </button>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          side="bottom"
          align="start"
          sideOffset={8}
          collisionPadding={12}
          onKeyDown={onListKeyDown}
          onOpenAutoFocus={(e) => {
            // Focus the list itself, so no option shows a focus ring until the keyboard is used.
            e.preventDefault();
            (e.currentTarget as HTMLElement).focus();
          }}
          tabIndex={-1}
          role="listbox"
          className={cn(
            "popover-anim z-[60] overflow-y-auto overscroll-contain",
            "rounded-xl border border-border bg-white p-1 shadow-[var(--shadow-dropdown)] focus:outline-none"
          )}
          style={{
            width: "var(--radix-popover-trigger-width)",
            minWidth: "12rem",
            maxHeight: "min(20rem, var(--radix-popover-content-available-height))",
          }}
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                data-no-press
                className={cn(
                  "flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-start text-sm transition-colors duration-100",
                  "hover:bg-primary-wash focus-visible:bg-primary-wash focus-visible:outline-none",
                  isSelected && "bg-primary-wash"
                )}
              >
                <span className={cn("text-text-main", isSelected ? "font-semibold" : "font-medium")}>{opt.label}</span>
                {isSelected && <Check className="h-4 w-4 shrink-0 text-primary-strong" />}
              </button>
            );
          })}
        </Popover.Content>
      </Popover.Portal>

      {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
    </div>
    </Popover.Root>
  );
}
