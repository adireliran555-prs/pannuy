"use client";

import { useEffect, useId, useRef, useState } from "react";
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
  const rootRef = useRef<HTMLDivElement>(null);
  const ghost = variant === "ghost";

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClickOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const selected = options.find((o) => o.value === value);

  return (
    <div ref={rootRef} className={cn("relative", ghost ? "space-y-1" : "space-y-1.5", className)}>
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
      <button
        type="button"
        aria-labelledby={`${id}-label`}
        aria-expanded={open}
        aria-haspopup="listbox"
        data-no-press
        onClick={() => setOpen((v) => !v)}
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

      {open && (
        <div
          role="listbox"
          className={cn(
            "pop-in absolute inset-x-0 top-full z-50 mt-2 max-h-72 overflow-y-auto",
            "rounded-xl border border-border bg-white p-1 shadow-[var(--shadow-dropdown)]"
          )}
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
        </div>
      )}

      {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
    </div>
  );
}
