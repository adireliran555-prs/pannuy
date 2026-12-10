import { cn } from "@/lib/utils";
import { Check } from "lucide-react";

interface Step {
  label: string;
}

interface StepProgressProps {
  steps: Step[];
  currentStep: number; // 1-based
  className?: string;
}

export default function StepProgress({
  steps,
  currentStep,
  className,
}: StepProgressProps) {
  return (
    <ol className={cn("flex items-start gap-0 list-none p-0 m-0", className)}>
      {steps.map((step, index) => {
        const stepNum = index + 1;
        const isDone = stepNum < currentStep;
        const isActive = stepNum === currentStep;
        const isUpcoming = stepNum > currentStep;

        return (
          <li
            key={index}
            aria-current={isActive ? "step" : undefined}
            className="flex items-center flex-1 last:flex-none min-w-0"
          >
            <div className="flex flex-col items-center gap-1.5">
              <div
                className={cn(
                  "tnum flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold transition-[background-color,color,box-shadow] duration-300",
                  isDone && "bg-primary-strong text-white",
                  isActive && "bg-primary-strong text-white ring-4 ring-primary/25",
                  isUpcoming && "border border-border-strong bg-white text-text-muted"
                )}
              >
                {isDone ? <Check className="h-4 w-4" /> : stepNum}
              </div>
              <span
                className={cn(
                  "text-xs font-medium text-center leading-tight max-w-[4.5rem] sm:max-w-none",
                  isActive && "font-bold text-text-main",
                  isUpcoming && "text-text-muted",
                  isDone && "text-primary-strong"
                )}
              >
                {step.label}
              </span>
            </div>

            {/* Connector line — between steps, not after last */}
            {index < steps.length - 1 && (
              <div
                aria-hidden
                className="relative mx-2 mt-[17px] h-px flex-1 self-start overflow-hidden bg-border-strong"
              >
                <div
                  className={cn(
                    "absolute inset-0 origin-right bg-primary-strong transition-transform duration-500 ease-out",
                    isDone ? "scale-x-100" : "scale-x-0"
                  )}
                />
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
