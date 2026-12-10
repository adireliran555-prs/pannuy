"use client";

import { cn } from "@/lib/utils";
import { InputHTMLAttributes, forwardRef, useId } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  ltr?: boolean;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, helperText, ltr = false, className, id, ...props }, ref) => {
    const generatedId = useId();
    const inputId = id || generatedId;
    const errorId = `${inputId}-error`;
    const helperId = `${inputId}-helper`;
    const describedBy = error ? errorId : helperText ? helperId : undefined;

    return (
      <div className="flex flex-col gap-1.5 w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="text-sm font-semibold text-text-main"
          >
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          dir={ltr ? "ltr" : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            "w-full h-12 rounded-xl border px-4 text-base transition-[border-color,box-shadow] duration-200",
            "bg-white text-text-main placeholder:text-text-muted",
            "border-border-strong/70 hover:border-border-strong focus:outline-none focus-visible:outline-none focus:border-primary-strong focus:ring-4 focus:ring-primary/15",
            "disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-surface",
            error && "border-danger focus:border-danger focus:ring-danger/15",
            ltr && "text-left",
            className
          )}
          {...props}
        />
        {error && (
          <p id={errorId} role="alert" className="text-sm text-danger font-medium">{error}</p>
        )}
        {helperText && !error && (
          <p id={helperId} className="text-sm text-text-muted">{helperText}</p>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";

export default Input;
