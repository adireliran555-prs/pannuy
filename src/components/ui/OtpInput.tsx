"use client";

import { cn } from "@/lib/utils";
import { useRef, KeyboardEvent, ClipboardEvent } from "react";

interface OtpInputProps {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  disabled?: boolean;
  error?: string;
  autoFocus?: boolean;
}

export default function OtpInput({
  value,
  onChange,
  length = 6,
  disabled = false,
  error,
  autoFocus = true,
}: OtpInputProps) {
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const digits = value.split("").slice(0, length);
  while (digits.length < length) digits.push("");

  const focusIndex = (index: number) => {
    const clamped = Math.max(0, Math.min(length - 1, index));
    inputRefs.current[clamped]?.focus();
  };

  const handleChange = (index: number, char: string) => {
    if (!/^\d*$/.test(char)) return;
    const newDigits = [...digits];
    newDigits[index] = char.slice(-1);
    const newValue = newDigits.join("");
    onChange(newValue);
    if (char && index < length - 1) {
      focusIndex(index + 1);
    }
  };

  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      if (digits[index]) {
        const newDigits = [...digits];
        newDigits[index] = "";
        onChange(newDigits.join(""));
      } else if (index > 0) {
        focusIndex(index - 1);
        const newDigits = [...digits];
        newDigits[index - 1] = "";
        onChange(newDigits.join(""));
      }
    } else if (e.key === "ArrowRight") {
      focusIndex(index - 1); // RTL: right goes to previous
    } else if (e.key === "ArrowLeft") {
      focusIndex(index + 1); // RTL: left goes to next
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
    onChange(pasted.padEnd(length, "").slice(0, length).replace(/\s/g, ""));
    if (pasted.length > 0) {
      focusIndex(Math.min(pasted.length, length - 1));
    }
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <div
        className="flex gap-1.5 sm:gap-3"
        dir="ltr" // OTP always LTR
      >
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(el) => {
              inputRefs.current[index] = el;
            }}
            type="text"
            inputMode="numeric"
            pattern="\d*"
            autoComplete={index === 0 ? "one-time-code" : "off"}
            aria-label={`ספרה ${index + 1} מתוך ${length}`}
            aria-invalid={error ? true : undefined}
            maxLength={1}
            value={digit}
            disabled={disabled}
            autoFocus={autoFocus && index === 0}
            onChange={(e) => handleChange(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            onPaste={handlePaste}
            onFocus={(e) => e.target.select()}
            className={cn(
              "tnum h-14 w-11 rounded-xl border text-center text-2xl font-bold sm:h-16 sm:w-14",
              "outline-none transition-[border-color,box-shadow,background-color] duration-200",
              "bg-white text-text-main",
              digit
                ? "border-primary-strong bg-primary-wash"
                : "border-border-strong/70 hover:border-border-strong",
              "focus:border-primary-strong focus:ring-4 focus:ring-primary/15",
              error && "border-danger focus:border-danger focus:ring-danger/15",
              disabled && "cursor-not-allowed opacity-50"
            )}
          />
        ))}
      </div>
      {error && (
        <p role="alert" className="text-sm font-medium text-danger">{error}</p>
      )}
    </div>
  );
}
