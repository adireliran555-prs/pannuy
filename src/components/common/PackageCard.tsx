"use client";

import { Check } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";

interface PackageCardProps {
  name: string;
  price: number;
  hours?: number | null;
  includes: string[];
  isPopular?: boolean;
  onSelect?: () => void;
  className?: string;
}

export default function PackageCard({
  name,
  price,
  hours,
  includes,
  isPopular,
  onSelect,
  className,
}: PackageCardProps) {
  return (
    <div
      className={cn(
        "relative flex flex-col rounded-2xl border bg-white p-6",
        isPopular
          ? "border-primary-strong shadow-[var(--shadow-card-hover)]"
          : "border-border shadow-[var(--shadow-card)]",
        className
      )}
    >
      {isPopular && (
        <span className="absolute -top-3 start-5 rounded-full bg-primary-strong px-3 py-1 text-xs font-bold text-white">
          הכי פופולרי
        </span>
      )}

      <div>
        <h3 className="text-lg font-bold text-text-main">{name}</h3>
        {hours ? (
          <p className="tnum mt-0.5 text-sm text-text-muted">{hours} שעות</p>
        ) : null}
      </div>

      <p className="font-display tnum mt-4 text-4xl font-bold leading-none text-text-main">
        {formatPrice(price)}
      </p>

      <ul className="mt-5 flex-1 space-y-2.5 border-t border-border pt-5">
        {includes.map((item, idx) => (
          <li key={idx} className="flex items-start gap-2.5 text-sm">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary-strong" />
            <span className="text-text-main">{item}</span>
          </li>
        ))}
      </ul>

      {onSelect && (
        <Button
          onClick={onSelect}
          fullWidth
          variant={isPopular ? "primary" : "secondary"}
          className="mt-6"
        >
          בחרו חבילה
        </Button>
      )}
    </div>
  );
}
