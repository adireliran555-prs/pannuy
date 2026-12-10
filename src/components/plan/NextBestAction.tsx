"use client";

import Link from "next/link";
import type { PlanItemDTO } from "@/types/event";
import { PLAN_PYRAMID, getPyramidStep } from "@/lib/event-planning";
import { CATEGORY_LABELS, CATEGORY_LABELS_SINGULAR } from "@/lib/categories";
import { ArrowLeft } from "lucide-react";
import CategoryIcon from "./CategoryIcon";

interface NextBestActionProps {
  items: PlanItemDTO[];
}

/** Picks the most valuable next step (first pyramid category still open),
 *  in pyramid order. Renders nothing when nothing is actionable. */
function pickNext(items: PlanItemDTO[]): PlanItemDTO | null {
  const byCat = new Map(items.map((i) => [i.category, i]));
  // First priority: a category the couple hasn't touched yet.
  for (const step of PLAN_PYRAMID) {
    const item = byCat.get(step.category);
    if (item && (item.status === "PENDING" || item.status === "BROWSING")) {
      return item;
    }
  }
  // Fallback: a skipped essential still worth revisiting.
  for (const step of PLAN_PYRAMID) {
    if (!step.essential) continue;
    const item = byCat.get(step.category);
    if (item && item.status === "SKIPPED") return item;
  }
  return null;
}

export default function NextBestAction({ items }: NextBestActionProps) {
  const item = pickNext(items);
  if (!item) return null;

  const step = getPyramidStep(item.category);
  const label = CATEGORY_LABELS[item.category] ?? item.category;
  const singular = CATEGORY_LABELS_SINGULAR[item.category] ?? label;

  return (
    <section
      aria-label="הצעד הבא שלכם"
      className="rounded-2xl bg-ink p-5 text-white shadow-[var(--shadow-card-hover)] sm:p-6"
    >
      <div className="flex items-start gap-4">
        <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-primary/20 text-primary">
          <CategoryIcon category={item.category} className="h-6 w-6" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-white/70">הצעד הבא שלכם</p>
          <h2 className="mt-0.5 text-2xl font-bold leading-tight">{label}</h2>
          {step?.tagline && (
            <p className="mt-1.5 text-sm leading-relaxed text-white/75">{step.tagline}</p>
          )}
        </div>
      </div>
      <Link
        href={`/plan/${item.category}`}
        className="pressable group mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-7 font-bold text-ink hover:bg-primary-light sm:w-auto"
      >
        בואו נבחר {singular}
        <ArrowLeft className="h-4 w-4 transition-[translate] duration-200 group-hover:-translate-x-1" />
      </Link>
    </section>
  );
}
