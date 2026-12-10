"use client";

import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import type { PlanItemDTO } from "@/types/event";
import type { PyramidStep } from "@/lib/event-planning";
import { formatIls } from "@/lib/event-planning";
import { CATEGORY_LABELS } from "@/lib/categories";
import { cn } from "@/lib/utils";
import Badge from "@/components/ui/Badge";
import StatusBadge from "./StatusBadge";
import CategoryIcon from "./CategoryIcon";

interface PyramidTierProps {
  item: PlanItemDTO;
  step: PyramidStep;
}

/** One category row on the plan dashboard. Links into its category step,
 *  unless the tier is marked NOT_NEEDED (dimmed, non-interactive). */
export default function PyramidTier({ item, step }: PyramidTierProps) {
  const clickable = item.status !== "NOT_NEEDED";
  const label = CATEGORY_LABELS[item.category] ?? item.category;

  const sub =
    item.status === "SELECTED" && item.selectedSupplier
      ? [item.selectedSupplier.name, item.selectedPackage?.nameHe]
          .filter(Boolean)
          .join(" · ")
      : step.tagline;

  const row = (
    <div
      className={cn(
        "rounded-2xl border border-border bg-white p-4",
        clickable
          ? "group shadow-[var(--shadow-card)] transition-[border-color,box-shadow] duration-200 hover:border-border-strong hover:shadow-[var(--shadow-card-hover)]"
          : "opacity-60"
      )}
    >
      <div className="flex items-center gap-3">
        {/* Category icon: filled once a supplier is chosen */}
        <div
          className={cn(
            "flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl",
            item.status === "SELECTED"
              ? "bg-primary-strong text-white"
              : "bg-primary-wash text-primary-strong"
          )}
        >
          <CategoryIcon category={item.category} />
        </div>

        {/* Name + sub */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h3 className="truncate font-bold text-text-main">{label}</h3>
            {!step.essential && (
              <Badge variant="default" size="sm">
                רשות
              </Badge>
            )}
          </div>
          <p className="truncate text-sm text-text-muted">{sub}</p>
        </div>

        {/* Status + amount */}
        <div className="flex flex-shrink-0 flex-col items-end gap-1">
          <StatusBadge status={item.status} />
          {item.status === "SELECTED" && item.committedPrice != null ? (
            <span dir="ltr" className="tnum text-sm font-bold text-text-main">
              {formatIls(item.committedPrice)}
            </span>
          ) : (
            item.allocatedBudget != null && (
              <span className="tnum hidden text-xs text-text-muted min-[400px]:inline">
                תקציב מומלץ{" "}
                <span dir="ltr">≈ {formatIls(item.allocatedBudget)}</span>
              </span>
            )
          )}
        </div>

        {clickable && (
          <ChevronLeft className="h-5 w-5 flex-shrink-0 text-text-muted transition-[translate] duration-200 group-hover:-translate-x-1" />
        )}
      </div>
    </div>
  );

  if (clickable) {
    return (
      <Link href={`/plan/${item.category}`} className="pressable block rounded-2xl">
        {row}
      </Link>
    );
  }
  return row;
}
