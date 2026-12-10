import Stars from "@/components/ui/Stars";
import { cn, formatRelativeHebrew } from "@/lib/utils";

interface ReviewCardProps {
  reviewerName: string;
  date: string;
  rating: number;
  text: string;
  className?: string;
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("");
}

export default function ReviewCard({
  reviewerName,
  date,
  rating,
  text,
  className,
}: ReviewCardProps) {
  const initials = getInitials(reviewerName);

  return (
    <div
      className={cn(
        "space-y-3 rounded-2xl border border-border bg-white p-5",
        className
      )}
    >
      <div className="flex items-start gap-3">
        {/* Avatar */}
        <div
          aria-hidden
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-wash text-sm font-bold text-primary-dark"
        >
          {initials}
        </div>

        {/* Meta */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-text-main">{reviewerName}</span>
            <span className="text-xs text-text-muted flex-shrink-0">{formatRelativeHebrew(date)}</span>
          </div>
          <Stars rating={rating} size="sm" className="mt-0.5" />
        </div>
      </div>

      <p className="text-sm leading-relaxed text-text-main">{text}</p>
    </div>
  );
}
