"use client";

import { useId, useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface MultiSelectOption {
  value: string;
  label: string;
}

interface MultiSelectDropdownProps {
  label?: string;
  values: string[];
  onChange: (values: string[]) => void;
  options: MultiSelectOption[];
  placeholder?: string;
  error?: string;
  className?: string;
  variant?: "boxed" | "ghost";
}

export default function MultiSelectDropdown({
  label,
  values,
  onChange,
  options,
  placeholder = "בחרו",
  error,
  className,
  variant = "boxed",
}: MultiSelectDropdownProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const ghost = variant === "ghost";

  const toggle = (value: string) => {
    onChange(
      values.includes(value)
        ? values.filter((v) => v !== value)
        : [...values, value]
    );
  };

  const summary =
    values.length === 0
      ? placeholder
      : options
          .filter((o) => values.includes(o.value))
          .map((o) => o.label)
          .join(" · ");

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
          values.length === 0 ? "text-text-muted" : "text-text-main"
        )}
      >
        <span className="truncate">{summary}</span>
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
          aria-multiselectable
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
            const selected = values.includes(opt.value);
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => toggle(opt.value)}
                data-no-press
                className={cn(
                  "flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-start text-sm transition-colors duration-100",
                  "hover:bg-primary-wash focus-visible:bg-primary-wash focus-visible:outline-none",
                  selected && "bg-primary-wash"
                )}
              >
                <span className={cn("text-text-main", selected ? "font-semibold" : "font-medium")}>{opt.label}</span>
                <span
                  aria-hidden
                  className={cn(
                    "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors duration-100",
                    selected ? "border-primary-strong bg-primary-strong text-white" : "border-border-strong bg-white"
                  )}
                >
                  {selected && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                </span>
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
