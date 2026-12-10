// Shared presentation for every admin page: one page header, one table style,
// one set of compact row actions. Presentation only, no data or behaviour.
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function AdminPageHeader({
  title,
  context,
  action,
}: {
  title: string;
  context?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <header className="rise mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold text-text-main sm:text-3xl">{title}</h1>
        {context ? (
          <p className="tnum mt-1 max-w-2xl text-sm text-text-muted">{context}</p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </header>
  );
}

/** White framed box; wide tables scroll inside it and keep their header row in view. */
export function AdminTable({
  children,
  className,
  minWidth = "min-w-[720px]",
}: {
  children: ReactNode;
  className?: string;
  minWidth?: string;
}) {
  return (
    <div className={cn("overflow-hidden rounded-2xl border border-border bg-white", className)}>
      <div className="max-h-[calc(100dvh-13rem)] overflow-auto">
        <table className={cn("tnum w-full border-separate border-spacing-0 text-sm", minWidth)}>
          {children}
        </table>
      </div>
    </div>
  );
}

export const TH =
  "sticky top-0 z-10 border-b border-border bg-surface px-4 py-3 text-start text-xs font-semibold text-text-muted whitespace-nowrap";
export const TD = "border-b border-border/70 px-4 py-3 align-middle";
export const TR = "transition-colors hover:bg-primary-wash/60";

export function AdminEmpty({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-2xl border border-dashed border-border-strong bg-white px-6 py-12 text-center text-sm text-text-muted">
      {children}
    </p>
  );
}

const ACTION_BASE =
  "inline-flex min-h-11 sm:min-h-9 items-center justify-center gap-1.5 rounded-full px-3.5 text-xs font-semibold whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";

/** Compact row actions. `danger` is reserved for destructive or adversarial steps. */
export const ACTION = {
  primary: cn(ACTION_BASE, "bg-primary-strong text-white hover:bg-primary-dark"),
  neutral: cn(
    ACTION_BASE,
    "border border-border-strong bg-white text-text-main hover:border-primary-strong/60 hover:bg-primary-wash"
  ),
  success: cn(ACTION_BASE, "bg-success text-white hover:bg-[#25573F]"),
  danger: cn(
    ACTION_BASE,
    "border border-danger/30 bg-white text-danger hover:bg-danger-light"
  ),
  dangerSolid: cn(ACTION_BASE, "bg-danger text-white hover:bg-[#99201A]"),
} as const;

/** Segmented control / filter chips used above tables. */
export function chip(active: boolean) {
  return cn(
    "inline-flex min-h-11 sm:min-h-9 items-center rounded-full px-3.5 text-xs font-semibold whitespace-nowrap",
    active
      ? "bg-ink text-white"
      : "border border-border bg-white text-text-muted hover:border-border-strong hover:text-text-main"
  );
}

export const FIELD =
  "h-10 w-full rounded-xl border border-border-strong/70 bg-white px-3 text-sm text-text-main placeholder:text-text-muted transition-[border-color,box-shadow] hover:border-border-strong focus:border-primary-strong focus:outline-none focus:ring-4 focus:ring-primary/15";
