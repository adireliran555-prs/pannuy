"use client";

import Link from "next/link";
import type { PlanItemDTO } from "@/types/event";
import { getPyramidStep } from "@/lib/event-planning";
import { CATEGORY_LABELS } from "@/lib/categories";
import Badge from "@/components/ui/Badge";
import { CheckCircle2, ChevronLeft } from "lucide-react";
import StatusBadge from "./StatusBadge";
import CategoryIcon from "./CategoryIcon";

interface GapListProps {
  items: PlanItemDTO[];
}

/** Lists the open gaps in the plan: skipped items, plus still-pending
 *  essentials. NOT_NEEDED and SELECTED never count as gaps. */
export default function GapList({ items }: GapListProps) {
  const gaps = items
    .filter((item) => {
      if (item.status === "SKIPPED") return true;
      if (item.status === "PENDING" || item.status === "BROWSING") {
        return getPyramidStep(item.category)?.essential ?? false;
      }
      return false;
    })
    .sort(
      (a, b) =>
        (getPyramidStep(a.category)?.order ?? 0) -
        (getPyramidStep(b.category)?.order ?? 0)
    );

  if (gaps.length === 0) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-2xl border border-success/20 bg-success-light p-4 text-center font-semibold text-success">
        <CheckCircle2 className="h-5 w-5 flex-shrink-0" />
        אין פערים פתוחים, כל הכבוד!
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <h2 className="text-xl font-bold text-text-main">פערים שנשארו</h2>
        <Badge variant="warning" size="sm">
          {gaps.length}
        </Badge>
      </div>

      <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-white">
        {gaps.map((item) => {
          const label = CATEGORY_LABELS[item.category] ?? item.category;
          return (
            <li key={item.id}>
              <Link
                href={`/plan/${item.category}`}
                className="pressable group flex min-h-14 items-center gap-3 px-4 py-3 hover:bg-primary-wash"
              >
                <CategoryIcon category={item.category} className="flex-shrink-0 text-primary-strong" />
                <span className="flex-1 truncate font-semibold text-text-main">
                  {label}
                </span>
                <StatusBadge status={item.status} />
                <span className="inline-flex items-center gap-0.5 text-sm font-bold text-primary-strong">
                  להשלים
                  <ChevronLeft className="h-4 w-4 transition-[translate] duration-200 group-hover:-translate-x-1" />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
