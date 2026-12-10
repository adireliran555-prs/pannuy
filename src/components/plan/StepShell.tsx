"use client";

import type { ReactNode } from "react";
import Button from "@/components/ui/Button";
import TopEventsLogo from "@/components/common/TopEventsLogo";

interface StepShellProps {
  stepIndex: number;
  stepCount: number;
  title: string;
  subtitle?: string;
  onBack?: () => void;
  onNext: () => void;
  nextLabel?: string;
  nextDisabled?: boolean;
  isLoading?: boolean;
  canSkip?: boolean;
  onSkip?: () => void;
  children: ReactNode;
}

/** Full-screen frame for a single intake question: slim progress bar at
 *  the top, then the question card and its back/next actions grouped
 *  together and vertically centered in the remaining space. */
export default function StepShell({
  stepIndex,
  stepCount,
  title,
  subtitle,
  onBack,
  onNext,
  nextLabel,
  nextDisabled = false,
  isLoading = false,
  canSkip = false,
  onSkip,
  children,
}: StepShellProps) {
  const pct = ((stepIndex + 1) / stepCount) * 100;

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col px-4 pt-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
      {/* Header: logo + slim progress bar (stays at the top) */}
      <div className="mb-6 shrink-0 space-y-4">
        <div className="flex items-center justify-between">
          <TopEventsLogo href="/" size="sm" />
          <p className="tnum text-sm text-text-muted">
            שלב {stepIndex + 1} מתוך {stepCount}
          </p>
        </div>
        <div
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={stepCount}
          aria-valuenow={stepIndex + 1}
          aria-label="התקדמות בשאלון"
          className="h-1 overflow-hidden rounded-full bg-border"
        >
          <div
            className="h-full w-full origin-right rounded-full bg-primary-strong transition-transform duration-500 ease-out"
            style={{ transform: `scaleX(${pct / 100})` }}
          />
        </div>
      </div>

      {/* Question card + actions: one group, vertically centered in the
          remaining space. Grows past the viewport (page scrolls) on tall
          steps rather than clipping. */}
      <div className="flex flex-1 flex-col justify-center py-6">
        {/* key: the question re-enters on every step change */}
        <div key={stepIndex} className="rise space-y-6">
          <div className="space-y-2">
            <h1 className="text-3xl font-bold leading-tight text-text-main sm:text-4xl">
              {title}
            </h1>
            {subtitle && (
              <p className="leading-relaxed text-text-muted">{subtitle}</p>
            )}
          </div>
          <div>{children}</div>
        </div>

        {/* Actions: stay attached to the card */}
        <div className="mt-8">
          <div className="flex items-center gap-3">
            {stepIndex > 0 && onBack && (
              <Button variant="ghost" size="lg" onClick={onBack} disabled={isLoading}>
                חזרה
              </Button>
            )}
            <Button
              variant="primary"
              size="lg"
              fullWidth
              onClick={onNext}
              disabled={nextDisabled}
              isLoading={isLoading}
            >
              {nextLabel ?? "המשיכו"}
            </Button>
          </div>
          {canSkip && onSkip && (
            <div className="mt-2 flex justify-center">
              <Button
                variant="ghost"
                size="sm"
                onClick={onSkip}
                disabled={isLoading}
              >
                דלגו על השלב
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
